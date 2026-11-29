// Whether the town has been compiled and uploaded to the GPU (see Warmup.tsx).
import { useSyncExternalStore } from 'react'

let warm = false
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
