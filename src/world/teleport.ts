import type { CarState } from './car.ts'

/** QA only: jump the car somewhere. Exposed on window in development builds, never in production. */
export const teleportRequest: { next: CarState | null } = { next: null }

export function teleport(x: number, z: number, heading = 0): void {
  teleportRequest.next = { x, z, heading, speed: 0 }
}

type WrapListener = (dx: number, dz: number) => void
const wrapListeners = new Set<WrapListener>()

/** The town loops: anything that remembers where the car was hears how far the seam moved it. */
export function onWrap(listener: WrapListener): () => void {
  wrapListeners.add(listener)
  return () => wrapListeners.delete(listener)
}

export function emitWrap(dx: number, dz: number): void {
  for (const listener of wrapListeners) listener(dx, dz)
}
