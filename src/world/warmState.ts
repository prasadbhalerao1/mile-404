// Whether the town has been compiled and uploaded to the GPU (see Warmup.tsx).
import { useSyncExternalStore } from 'react'

let warm = false
let progress = 0
/** Skipped film: nothing left to keep smooth, so the warm-up stops yielding between batches. */
let priority = false
/** Set when a hold ran out of patience: draw now, the remaining batches finish in the background. */
let released = false
const listeners = new Set<() => void>()
/** The Suspense boundaries that must all have resolved before the warm-up can see everything. */
export const PARTS = ['town', 'car'] as const
const arrived = new Set<string>()

export const warmup = {
  /** One run per page, however many times React mounts the component. */
  running: false,
  get done(): boolean {
    return warm
  },
  /** 0 to 1 across the compile and upload batches. */
  get progress(): number {
    return progress
  },
  setProgress(value: number): void {
    progress = value
    for (const listener of listeners) listener()
  },
  get priority(): boolean {
    return priority
  },
  hurry(): void {
    priority = true
  },
  get released(): boolean {
    return released
  },
  /** Set by the warm-up: puts every object back as it was, the instant drawing is released. */
  onRelease: null as (() => void) | null,
  release(): void {
    released = true
    this.onRelease?.()
    for (const listener of listeners) listener()
  },
  finish(): void {
    warm = true
    for (const listener of listeners) listener()
  },
  arrive(part: (typeof PARTS)[number]): void {
    arrived.add(part)
    for (const listener of listeners) listener()
  },
  get allArrived(): boolean {
    return PARTS.every((part) => arrived.has(part))
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}

/** True once the warm-up has run (or could not run, so the page never waits forever). */
export function useWarm(): boolean {
  return useSyncExternalStore(warmup.subscribe, () => warm)
}

/** True once every part of the town has mounted. */
export function useAllArrived(): boolean {
  return useSyncExternalStore(warmup.subscribe, () => warmup.allArrived)
}

export function useWarmProgress(): number {
  return useSyncExternalStore(warmup.subscribe, () => progress)
}

/** Whether the world may be drawn: compiled, or released early by a hold that couldn't wait. */
export function useCanRender(): boolean {
  return useSyncExternalStore(warmup.subscribe, () => warm || released)
}
