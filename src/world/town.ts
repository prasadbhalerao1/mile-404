// Hollow Mile's layout, in metres. x runs east, z runs north. Main Street runs along z at x = 0,
// Depot Street crosses it along x at z = 0, and the whole town wraps at HALF_SIZE.

export const HALF_SIZE = 90
/** Where the car waits on the homepage: on the road in from the south, before the welcome sign. */
export const CAR_START = { x: 2.2, z: -86 } as const
export const ROAD_WIDTH = 9
export const SIDEWALK = 3
/** Storefronts on Main Street stand at the back of the sidewalk. */
export const FRONTAGE = ROAD_WIDTH / 2 + SIDEWALK
/** Depot Street's sidewalks only run through the town centre. */
export const CROSS_SIDEWALK_EXTENT = 48

export type PlaceId = 'diner' | 'radio' | 'register' | 'room404' | 'drivein' | 'payphone'

export interface Rect {
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
}

export type Wall = 'stucco' | 'brick' | 'metal' | 'planks'

export interface Building extends Rect {
  readonly id: string
  readonly height: number
  /** The side the entrance faces. */
  readonly faces: 'east' | 'west' | 'north' | 'south'
}

export interface Stop {
  readonly place: PlaceId
  readonly label: string
  /** Where the car should stop to go in. */
  readonly x: number
  readonly z: number
  readonly radius: number
  /** The door this stop belongs to: the porch light and light pool sit here. */
  readonly door: { readonly x: number; readonly z: number }
  /** Places without a building (the drive-in) get the light pool but no porch lamp. */
  readonly porch?: boolean
}

const west = (z0: number, z1: number, depth: number, set = 0): Rect => ({ x0: -FRONTAGE - set - depth, x1: -FRONTAGE - set, z0, z1 })
const east = (z0: number, z1: number, depth: number, set = 0): Rect => ({ x0: FRONTAGE + set, x1: FRONTAGE + set + depth, z0, z1 })

/** Every building's footprint. Collision boxes and the minimap are generated from these. */
export const BUILDINGS: readonly Building[] = [
  // West side, south of Depot Street
  { id: 'diner', ...west(-26, -10, 10, 6.5), height: 5, faces: 'east' },
  { id: 'bank', ...west(-36, -29, 11.5), height: 7.5, faces: 'east' },
  { id: 'bureau', ...west(-47, -38, 10.5), height: 6, faces: 'east' },
  // West side, north
  { id: 'barber', ...west(8.5, 14, 7.5), height: 4.6, faces: 'east' },
  { id: 'hardware', ...west(15, 25, 11.5), height: 6.8, faces: 'east' },
  { id: 'radio', ...west(32, 42, 10, 6.5), height: 6, faces: 'east' },
  { id: 'church', ...west(50, 64, 11, 7), height: 6.5, faces: 'east' },
  // East side, south
  { id: 'gas', ...east(-22, -12, 8, 9.5), height: 4.2, faces: 'west' },
  { id: 'drugstore', ...east(-37, -29, 11.5), height: 6.4, faces: 'west' },
  { id: 'laundromat', ...east(-47, -39, 9.5), height: 4.8, faces: 'west' },
  // East side, north: the motel office on the corner, the rooms behind its lot.
  { id: 'motel-office', ...east(8.5, 14.5, 9, 7.5), height: 4.4, faces: 'west' },
  { id: 'motel', ...east(16, 44, 9, 7.5), height: 4.2, faces: 'west' },
  // Outskirts
  { id: 'feedstore', x0: -46, x1: -34, z0: -66, z1: -56, height: 6, faces: 'east' },
  { id: 'garage', x0: 34, x1: 44, z0: -48, z1: -38, height: 5, faces: 'west' },
]

export const MOTEL_ROOMS = [401, 402, 403, 404, 405, 406] as const
/** Room doors along the motel's street-facing wall, south to north. */
export const roomDoorZ = (index: number): number => 18.5 + index * 4.4
const motelFront = FRONTAGE + 7.5

export const STOPS: readonly Stop[] = [
  { place: 'diner', label: "Bell's Diner", x: -10.8, z: -18, radius: 4.5, door: { x: -FRONTAGE - 6.5, z: -18 } },
  { place: 'radio', label: 'WHM 40.4', x: -10.8, z: 37, radius: 4.5, door: { x: -FRONTAGE - 6.5, z: 37 } },
  { place: 'register', label: 'Milepost Motel · front desk', x: 11.6, z: 11.5, radius: 4, door: { x: motelFront, z: 11.5 } },
  { place: 'room404', label: 'Room 404', x: 11.6, z: roomDoorZ(3), radius: 3.6, door: { x: motelFront, z: roomDoorZ(3) } },
  { place: 'drivein', label: 'Starlight Drive-In', x: -67.5, z: 28.8, radius: 3.2, door: { x: -65, z: 28.8 }, porch: false },
]

export const ROADS: readonly Rect[] = [
  { x0: -ROAD_WIDTH / 2, x1: ROAD_WIDTH / 2, z0: -HALF_SIZE - 40, z1: HALF_SIZE + 40 },
  { x0: -HALF_SIZE - 40, x1: HALF_SIZE + 40, z0: -ROAD_WIDTH / 2, z1: ROAD_WIDTH / 2 },
]

/** Concrete lots and forecourts: parking, the gas station apron, the motel lot. */
export const LOTS: readonly Rect[] = [
  { x0: -FRONTAGE - 6.5, x1: -FRONTAGE, z0: -28, z1: -8 },
  { x0: -FRONTAGE - 6.5, x1: -FRONTAGE, z0: 30, z1: 44 },
  { x0: FRONTAGE, x1: FRONTAGE + 9.5, z0: -28, z1: -8.5 },
  { x0: FRONTAGE, x1: motelFront, z0: 8.5, z1: 50 },
  // The motel's back lot, reached round its north end: where the red line starts.
  { x0: motelFront, x1: motelFront + 20, z0: 44, z1: 50 },
  { x0: motelFront + 9, x1: motelFront + 20, z0: 16, z1: 44 },
]

/** Packed-gravel back alleys behind both rows of shops. */
export const ALLEYS: readonly Rect[] = [
  { x0: -30, x1: -26, z0: -70, z1: 70 },
  { x0: 26, x1: 30, z0: -70, z1: 8 },
]

const inside = (r: Rect, x: number, z: number, pad = 0): boolean =>
  x >= r.x0 - pad && x <= r.x1 + pad && z >= r.z0 - pad && z <= r.z1 + pad

export type SurfaceKind = 'road' | 'sidewalk' | 'lot' | 'gravel' | 'dirt'

/** What the wheels are on: drives the curb bump, the off-road slow-down and the minimap. */
export function surfaceAt(x: number, z: number): SurfaceKind {
  if (ROADS.some((r) => inside(r, x, z))) return 'road'
  if (Math.abs(x) <= FRONTAGE || (Math.abs(z) <= FRONTAGE && Math.abs(x) <= CROSS_SIDEWALK_EXTENT)) return 'sidewalk'
  if (LOTS.some((r) => inside(r, x, z))) return 'lot'
  if (ALLEYS.some((r) => inside(r, x, z))) return 'gravel'
  return 'dirt'
}

export function buildingAt(x: number, z: number, pad = 0): Building | null {
  return BUILDINGS.find((b) => inside(b, x, z, pad)) ?? null
}

/** The forbidden lot outside town where missing pages end up. Broken URLs arrive here. */
export const FORBIDDEN = { x: 62, z: -64, radius: 28 } as const

/** The old road out at Mile 404, behind the motel: the way out, revealed after Room 404. */
export const OLD_RAMP = { x: 50, z: 70, radius: 7 } as const
/** The red line June drew from the motel's back lot to the old road. */
export const RED_LINE: readonly [number, number][] = [
  [motelFront + 14, 26],
  [motelFront + 15, 38],
  [motelFront + 18, 50],
  [42, 60],
  [OLD_RAMP.x, OLD_RAMP.z],
]

export const WATER_TOWER = { x: -38, z: -20 } as const
export const DRIVE_IN = { x: -66, z: 30 } as const
export const TRAILER_COURT = { x: 54, z: 20 } as const

/** The payphone by the gas station: a booth with no light of its own, and only after dark. */
export const PAYPHONE = { x: FRONTAGE + 1.2, z: -9 } as const
export const PAYPHONE_STOP: Stop = { place: 'payphone', label: 'The ringing payphone', x: 3.2, z: -9, radius: 3.6, door: PAYPHONE, porch: false }

export function stopAt(x: number, z: number, night = false): Stop | null {
  const near = (stop: Stop): boolean => Math.hypot(stop.x - x, stop.z - z) <= stop.radius
  if (night && near(PAYPHONE_STOP)) return PAYPHONE_STOP
  return STOPS.find(near) ?? null
}
