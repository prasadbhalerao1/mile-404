import type { CarState } from './car.ts'

/** QA only: jump the car somewhere. Exposed on window in development builds, never in production. */
export const teleportRequest: { next: CarState | null } = { next: null }

export function teleport(x: number, z: number, heading = 0): void {
  teleportRequest.next = { x, z, heading, speed: 0 }
}
