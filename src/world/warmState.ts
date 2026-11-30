// Whether the town has been compiled and uploaded to the GPU (see Warmup.tsx).
import { useSyncExternalStore } from 'react'

let warm = false
let progress = 0
/** Set when a hold ran out of patience: draw now, the remaining batches finish in the background. */
let released = false
const listeners = new Set<() => void>()
/** The Suspense boundaries that must all have resolved before the warm-up can see everything. */
export const PARTS = ['town', 'car', 'ground'] as const
const arrived = new Set<string>()

export const warmup = {
  /** One run per page, however many times React mounts the component. */
  running: false,
  get done(): boolean {
    return warm
  },
  /** 0 until the first camera's compile finishes, then 1. */
  get progress(): number {
    return progress
  },
  setProgress(value: number): void {
    progress = value
    for (const listener of listeners) listener()
  },
  get released(): boolean {
    return released
  },
  release(): void {
    released = true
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
  arrivedPart(part: (typeof PARTS)[number]): boolean {
    return arrived.has(part)
  },
  get allArrived(): boolean {
    return PARTS.every((part) => arrived.has(part))
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}

/** Completion of the independent road scene, before the town or Rapier are needed. */
export const roadOpening = {
  ready: false,
  /** True while the opening shot is drawn once under the gate, so the film's first frame is never the GPU's first. */
  rehearsing: false,
  listeners: new Set<() => void>(),
  arrive(): void {
    this.ready = true
    for (const listener of this.listeners) listener()
  },
  rehearse(on: boolean): void {
    this.rehearsing = on
    for (const listener of this.listeners) listener()
  },
  subscribe(listener: () => void): () => void {
    roadOpening.listeners.add(listener)
    return () => roadOpening.listeners.delete(listener)
  },
  wait(cap: number): Promise<void> {
    if (this.ready) return Promise.resolve()
    return new Promise((resolve) => {
      const done = (): void => {
        window.clearTimeout(timer)
        this.listeners.delete(done)
        resolve()
      }
      const timer = window.setTimeout(done, cap)
      this.listeners.add(done)
    })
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

/** Whether the road opening has been rehearsed and is ready to film. */
export function useRoadReady(): boolean {
  return useSyncExternalStore(roadOpening.subscribe, () => roadOpening.ready)
}

/** Whether the opening is being drawn under the gate right now. */
export function useRoadRehearsing(): boolean {
  return useSyncExternalStore(roadOpening.subscribe, () => roadOpening.rehearsing)
}

/** Whether the town's models have all loaded and mounted (compiling comes later, at the hand-over). */
export function useTownArrived(): boolean {
  return useSyncExternalStore(warmup.subscribe, () => warmup.arrivedPart('town'))
}
