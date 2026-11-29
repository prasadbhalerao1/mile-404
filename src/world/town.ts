// Hollow Mile's layout, in metres. Main Street runs along z; the town wraps at HALF_SIZE.

export const HALF_SIZE = 90
/** Where the car waits on the homepage: on the road in, before the welcome sign. */
export const CAR_START = { x: 2.2, z: -86 } as const
export const ROAD_WIDTH = 9

export type PlaceId = 'diner' | 'radio' | 'register' | 'room404'

export interface Building {
  readonly id: string
  readonly x: number
  readonly z: number
  readonly width: number
  readonly depth: number
  readonly height: number
  readonly color: string
}

export interface Stop {
  readonly place: PlaceId
  readonly label: string
  /** Where the car should park to enter. */
  readonly x: number
  readonly z: number
  readonly radius: number
}

export const BUILDINGS: readonly Building[] = [
  { id: 'diner', x: -15, z: -18, width: 16, depth: 10, height: 5, color: '#c9d8d6' },
  { id: 'motel', x: 18, z: 16, width: 12, depth: 30, height: 4.5, color: '#e7d9b8' },
  { id: 'radio', x: -16, z: 34, width: 10, depth: 10, height: 6, color: '#d8cbb0' },
  { id: 'gas', x: 16, z: -38, width: 12, depth: 9, height: 4, color: '#e8e0cf' },
  { id: 'bureau', x: -15, z: -52, width: 11, depth: 9, height: 5.5, color: '#cfc2a4' },
]

export const STOPS: readonly Stop[] = [
  { place: 'diner', label: "Bell's Diner", x: -6, z: -18, radius: 5 },
  { place: 'radio', label: 'WHM 40.4', x: -7, z: 34, radius: 5 },
  { place: 'register', label: 'Milepost Motel · front desk', x: 8, z: 6, radius: 5 },
  { place: 'room404', label: 'Room 404', x: 8, z: 26, radius: 4 },
]

export interface Circle {
  x: number
  z: number
}

/** Push a car-sized circle out of any building it overlaps. Returns true on contact. */
export function resolveCollisions(position: Circle, radius: number): boolean {
  let hit = false
  for (const b of BUILDINGS) {
    const nearestX = Math.max(b.x - b.width / 2, Math.min(position.x, b.x + b.width / 2))
    const nearestZ = Math.max(b.z - b.depth / 2, Math.min(position.z, b.z + b.depth / 2))
    const dx = position.x - nearestX
    const dz = position.z - nearestZ
    const distance = Math.hypot(dx, dz)
    if (distance < radius) {
      hit = true
      if (distance === 0) {
        position.x += radius
        continue
      }
      const push = (radius - distance) / distance
      position.x += dx * push
      position.z += dz * push
    }
  }
  return hit
}

/** The forbidden lot outside town where missing pages end up. Broken URLs arrive here. */
export const FORBIDDEN = { x: 62, z: -64, radius: 28 } as const

/** The old road out at Mile 404, behind the motel: the way out, revealed after Room 404. */
export const OLD_RAMP = { x: 44, z: 34, radius: 7 } as const
/** The red line June drew from the motel's back lot to the old road. */
export const RED_LINE: readonly [number, number][] = [
  [24, 10],
  [30, 18],
  [36, 26],
  [44, 34],
]

export function stopAt(x: number, z: number): Stop | null {
  return STOPS.find((stop) => Math.hypot(stop.x - x, stop.z - z) <= stop.radius) ?? null
}
