// The scripted drive in "The Telegram": south down Interstate 40, right onto the visitor's road,
// west through the barricade and into the lot. 404 metres, end to end. Pure functions of time.

import { DRIVE_SECONDS, TELEGRAM_TIMES } from '../../lore/telegram.ts'
import { FORBIDDEN } from '../town.ts'

export interface Pose {
  readonly x: number
  readonly z: number
  /** Car heading: 0 faces +z, increasing toward +x. */
  readonly heading: number
  /** Metres per second along the path. */
  readonly speed: number
}

/** Where the drive ends, and play begins: in the lot, facing west toward town. */
export const END = { x: FORBIDDEN.x, z: FORBIDDEN.z - 14, heading: -Math.PI / 2 } as const

export const INTERSTATE_X = 150
const START_Z = 250
/** The turn: a quarter circle to the right, from southbound to westbound. */
const TURN_RADIUS = 28
const TURN_Z = END.z + TURN_RADIUS
const TURN_CENTRE = { x: INTERSTATE_X - TURN_RADIUS, z: TURN_Z }

const LEG_INTERSTATE = START_Z - TURN_Z
const LEG_TURN = (Math.PI / 2) * TURN_RADIUS
const LEG_BACK_ROAD = TURN_CENTRE.x - END.x
export const PATH_LENGTH = LEG_INTERSTATE + LEG_TURN + LEG_BACK_ROAD

/** The visitor's road, stencilled on the interstate ahead of the turn (z of each line). */
export const STENCIL_Z = [14, -12] as const
/** The barricade across the back road, already shoved aside: the car goes through the gap. */
export const BARRICADE_X = 110
/** Where the back road leaves the turn, at the interstate. */
export const TURN_START = { x: INTERSTATE_X, z: TURN_Z } as const

// [seconds, metres]: straight lines between, eased out on the last stretch.
const DISTANCE_KEYS = [
    [0, 0],
    [11.5, LEG_INTERSTATE],
    [15, LEG_INTERSTATE + LEG_TURN],
    [21, LEG_INTERSTATE + LEG_TURN + 46],
    [DRIVE_SECONDS, PATH_LENGTH],
] as const

/** Distance travelled at `t` seconds into the drive: fast on the interstate, slowing to a stop. */
export function distanceAt(t: number): number {
  const keys = DISTANCE_KEYS
  if (t <= 0) return 0
  for (let i = 1; i < keys.length; i++) {
    const [t1, d1] = keys[i]!
    const [t0, d0] = keys[i - 1]!
    if (t > t1) continue
    const k = (t - t0) / (t1 - t0)
    const eased = i === keys.length - 1 ? 1 - (1 - k) * (1 - k) : k
    return d0 + (d1 - d0) * eased
  }
  return PATH_LENGTH
}

/** Position and heading at a distance along the path. */
export function poseAtDistance(d: number): Omit<Pose, 'speed'> {
  if (d <= LEG_INTERSTATE) return { x: INTERSTATE_X, z: START_Z - d, heading: Math.PI }
  if (d <= LEG_INTERSTATE + LEG_TURN) {
    // Turning right while southbound swings the car west round the centre.
    const a = (d - LEG_INTERSTATE) / TURN_RADIUS
    return { x: TURN_CENTRE.x + Math.cos(a) * TURN_RADIUS, z: TURN_CENTRE.z - Math.sin(a) * TURN_RADIUS, heading: Math.PI + a }
  }
  const along = Math.min(d - LEG_INTERSTATE - LEG_TURN, LEG_BACK_ROAD)
  return { x: TURN_CENTRE.x - along, z: END.z, heading: Math.PI * 1.5 }
}

/** The car at `t` seconds after tuning in. Parked at the end once the drive is over. */
export function poseAt(t: number): Pose {
  const local = Math.max(0, t - TELEGRAM_TIMES.drive)
  const d = distanceAt(local)
  const ahead = distanceAt(local + 0.05)
  const pose = poseAtDistance(d)
  return { ...pose, speed: (ahead - d) / 0.05 }
}

/**
 * The film's shared clock and switches, read by the car, the camera, the set and the page.
 * Times come from one wall clock, so a stalled frame never puts picture and sound out of step.
 */
export const film = {
  active: false,
  /** Set while the opening is rehearsed under the gate; the real film clears it when it starts. */
  rehearsal: false,
  startedAt: 0,
  /** 0 to 1: the headlights die and flicker on cue. */
  headlights: 1,
  /** A townsperson placed by the film, or null. */
  figure: null as { x: number; z: number; yaw: number } | null,
  get t(): number {
    return (performance.now() - this.startedAt) / 1000
  },
}
