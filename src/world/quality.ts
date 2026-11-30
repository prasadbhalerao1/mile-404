import { useSyncExternalStore } from 'react'

// Graphics quality: three profiles, a first guess from the hardware, and a controller that steps
// down when the frame rate sags for a while and back up only after a long, steady recovery.

export type Tier = 'high' | 'medium' | 'low'
export type QualityMode = 'auto' | Tier

export interface QualityProfile {
  /** Upper bound on the canvas pixel ratio (never above the screen's own). */
  readonly dpr: number
  readonly shadowMap: number
  /** Screen-space ambient occlusion: a whole extra pass over the scene. */
  readonly ao: boolean
  readonly bloom: boolean
  /** WebGPU allows 1 or 4 samples. */
  readonly msaa: 0 | 4
  /** Share of grass tufts and dust motes drawn. */
  readonly detail: number
}

export const PROFILES: Record<Tier, QualityProfile> = {
  high: { dpr: 1.75, shadowMap: 2048, ao: true, bloom: true, msaa: 4, detail: 1 },
  medium: { dpr: 1.25, shadowMap: 1024, ao: false, bloom: true, msaa: 4, detail: 0.6 },
  low: { dpr: 1, shadowMap: 512, ao: false, bloom: true, msaa: 0, detail: 0.3 },
}

export const TIERS: readonly Tier[] = ['high', 'medium', 'low']

export interface Hardware {
  readonly cores?: number
  /** navigator.deviceMemory, in GB (Chromium only). */
  readonly memory?: number
  readonly coarse: boolean
  /** Physical pixels the canvas would cover at full pixel ratio. */
  readonly pixels: number
}

/** A first guess before any frame has been measured. The controller corrects it. */
export function guessTier(hw: Hardware): Tier {
  if ((hw.memory !== undefined && hw.memory <= 2) || (hw.cores !== undefined && hw.cores <= 2)) return 'low'
  // Phones and tablets: a big, dense screen on a small GPU.
  if (hw.coarse || (hw.memory !== undefined && hw.memory <= 4) || (hw.cores !== undefined && hw.cores <= 4)) return 'medium'
  // Very large screens cost more than the profile's pixel ratio cap saves.
  if (hw.pixels > 3840 * 2160 * 1.1) return 'medium'
  // Start where nobody lags and earn the top tier: only a clearly strong machine starts on high.
  // Everything else climbs to it after a stretch of smooth frames, rather than stuttering first.
  if ((hw.cores ?? 0) >= 8 && (hw.memory ?? 0) >= 8) return 'high'
  return 'medium'
}

export const ADAPT = {
  /** Seconds of history the frame rate is judged over. */
  window: 4,
  /** Below this, sustained over the window, the tier steps down. */
  poor: 42,
  /** Above this, sustained for `recover` seconds, it may step back up. */
  good: 57,
  recover: 25,
  /** No decision for this long after any change (shaders compile, caches warm). */
  settle: 5,
  /** A step back up that fails again within this time locks the lower tier for the visit. */
  relapse: 30,
  /** Frames longer than this are hitches or a hidden tab, never a measurement. */
  maxFrame: 0.25,
} as const

/**
 * Pure frame-rate logic, fed one frame at a time. It only ever moves one tier, waits after every
 * change, and stops trying to climb once climbing has failed.
 */
export class Adaptive {
  tier: Tier
  private times: number[] = []
  private clock = 0
  private changedAt = 0
  private goodSince: number | null = null
  private raisedAt: number | null = null
  private ceiling: Tier = 'high'

  constructor(start: Tier, ceiling: Tier = 'high') {
    this.tier = start
    this.ceiling = ceiling
  }

  /** Feeds one frame; returns the new tier when it changes. */
  frame(delta: number, visible: boolean): Tier | null {
    if (!visible || delta <= 0 || delta > ADAPT.maxFrame) {
      // A hidden tab or a hitch breaks any streak; it is not evidence either way.
      this.times = []
      this.goodSince = null
      return null
    }
    this.clock += delta
    // Frames just after a change say nothing about the new tier yet.
    if (this.clock - this.changedAt < ADAPT.settle) return null
    this.times.push(delta)
    let total = this.times.reduce((a, b) => a + b, 0)
    while (total > ADAPT.window && this.times.length > 1) total -= this.times.shift()!
    if (total < ADAPT.window * 0.9) return null

    const fps = this.times.length / total
    const index = TIERS.indexOf(this.tier)
    const lower = TIERS[index + 1]
    const higher = TIERS[index - 1]
    if (fps < ADAPT.poor && lower) {
      // Climbing failed: this visit stays at the tier we came down to.
      if (this.raisedAt !== null && this.clock - this.raisedAt < ADAPT.relapse) this.ceiling = lower
      return this.change(lower)
    }
    if (fps > ADAPT.good && higher && TIERS.indexOf(this.ceiling) < index) {
      this.goodSince ??= this.clock
      if (this.clock - this.goodSince > ADAPT.recover) {
        this.raisedAt = this.clock
        return this.change(higher)
      }
    } else {
      this.goodSince = null
    }
    return null
  }

  private change(tier: Tier): Tier {
    this.tier = tier
    this.changedAt = this.clock
    this.times = []
    this.goodSince = null
    return tier
  }
}

const KEY = 'hollow-mile-quality'

function readMode(): QualityMode {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'high' || saved === 'medium' || saved === 'low' ? saved : 'auto'
  } catch {
    return 'auto'
  }
}

function hardware(): Hardware {
  if (typeof window === 'undefined') return { coarse: false, pixels: 0 }
  const nav = navigator as Navigator & { deviceMemory?: number }
  const dpr = Math.min(window.devicePixelRatio || 1, PROFILES.high.dpr)
  return {
    cores: nav.hardwareConcurrency || undefined,
    memory: nav.deviceMemory,
    coarse: window.matchMedia('(pointer: coarse)').matches,
    pixels: window.innerWidth * window.innerHeight * dpr * dpr,
  }
}

type Listener = () => void

/** The page's quality setting: a manual choice, or Auto driven by the adaptive controller. */
class Quality {
  mode: QualityMode = readMode()
  /** While a film plays the tier never changes: a pipeline rebuild mid-shot is a visible stall. */
  hold = false
  private adaptive = new Adaptive(guessTier(hardware()))
  private listeners = new Set<Listener>()

  get tier(): Tier {
    return this.mode === 'auto' ? this.adaptive.tier : this.mode
  }

  get profile(): QualityProfile {
    return PROFILES[this.tier]
  }

  setMode(mode: QualityMode): void {
    this.mode = mode
    try {
      localStorage.setItem(KEY, mode)
    } catch {
      // Remembered for this visit only.
    }
    this.emit()
  }

  /** Called every rendered frame. */
  frame(delta: number): void {
    if (this.mode !== 'auto' || this.hold) return
    if (this.adaptive.frame(delta, document.visibilityState === 'visible')) this.emit()
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Changes whenever either the choice or the tier does. */
  snapshot = (): string => `${this.mode}:${this.tier}`

  private emit(): void {
    for (const listener of this.listeners) listener()
  }
}

export const quality = new Quality()

/** Re-renders when the tier or the manual choice changes. */
export function useQuality(): QualityProfile & { tier: Tier; mode: QualityMode } {
  useSyncExternalStore(quality.subscribe, quality.snapshot)
  return { ...quality.profile, tier: quality.tier, mode: quality.mode }
}
