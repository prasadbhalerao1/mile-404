import type { TownSounds } from '../audio/soundscape.ts'
import { DRIVE_IN, FRONTAGE, OLD_RAMP, PAYPHONE, RED_LINE, TRAILER_COURT, roomDoorZ } from './town.ts'

// Where each of the town's sounds lives. Every one has something to see at its position.
export const TOWN_SOUNDS: TownSounds = {
  emitters: [
    // Bell's Diner: voices and cutlery behind the glass, and a jukebox. Nobody is inside.
    { name: 'chatter', at: { x: -19, y: 1.5, z: -18 }, level: 0.32, reach: 30, filter: 900, when: 'always' },
    { name: 'jukebox', at: { x: -17, y: 1.5, z: -13 }, level: 0.3, reach: 34, filter: 1600, when: 'always' },
    { name: 'neon', at: { x: -8.4, y: 6, z: -25 }, level: 0.22, reach: 14, near: 3, when: 'always' },
    // The Cadillac parked outside with its headlights on: its radio is stuck on the jingle.
    { name: 'jingle', at: { x: -11.4, y: 1, z: -10.6 }, level: 0.22, reach: 16, near: 3, filter: 2200, when: 'always' },
    // The motel: its sign's neon, and the television in Room 405 through the wall.
    { name: 'neon', at: { x: FRONTAGE + 1, y: 7, z: 15.2 }, level: 0.22, reach: 14, near: 3, when: 'always' },
    { name: 'tv', at: { x: FRONTAGE + 7.6, y: 1.5, z: roomDoorZ(4) }, level: 0.42, reach: 18, near: 3, filter: 1300, when: 'always' },
    // WHM's mast: the carrier the whole town is tuned to.
    { name: 'carrier', at: { x: -34, y: 20, z: 37 }, level: 0.3, reach: 42, near: 12, filter: 3000, when: 'always' },
    // The drive-in: the 1961 newsreel, still playing to nobody, and its speakers hissing.
    { name: 'newsreel', at: { x: DRIVE_IN.x - 12, y: 6, z: DRIVE_IN.z }, level: 0.5, reach: 40, near: 10, filter: 3200, when: 'always' },
    { name: 'carrier', at: { x: DRIVE_IN.x, y: 1.2, z: DRIVE_IN.z }, level: 0.14, reach: 18, near: 4, filter: 5000, when: 'always' },
  ],
  diner: { x: -10, y: 1, z: -18 },
  church: { x: -20, y: 1, z: 57 },
  redLine: RED_LINE,
  ramp: { x: OLD_RAMP.x, y: 0, z: OLD_RAMP.z },
  trailers: { x: TRAILER_COURT.x, y: 1, z: TRAILER_COURT.z },
  payphone: { x: PAYPHONE.x, y: 1.5, z: PAYPHONE.z },
}
