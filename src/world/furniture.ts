import type { ColliderSpec } from './architecture/kit.ts'
import { CAMERA_OFFSET } from './camera.ts'
import { DRIVE_IN, FRONTAGE, HALF_SIZE, ROAD_WIDTH, TRAILER_COURT } from './town.ts'

// Street furniture and loose props, as data: the scene draws them, the physics world collides
// with them, and both read the same list.

export interface Placement {
  readonly x: number
  readonly z: number
  readonly rotation: number
}

const KERB = ROAD_WIDTH / 2 + 0.6

/** Street lamps: staggered down Main Street and along Depot Street through the centre. */
export const LAMPS: readonly Placement[] = [
  ...[-62, -40, -18, 18, 40, 62].flatMap((z, i) => [{ x: i % 2 ? KERB : -KERB, z, rotation: i % 2 ? -Math.PI / 2 : Math.PI / 2 }]),
  ...[-40, -18, 18, 40].map((x, i) => ({ x, z: i % 2 ? KERB : -KERB, rotation: i % 2 ? Math.PI : 0 })),
]

/** Faces the camera, which looks in from the south-east and never turns. */
const TO_CAMERA = Math.atan2(CAMERA_OFFSET.x, CAMERA_OFFSET.z)

/** Roadside billboards on open ground at the edges of town. */
export const BILLBOARDS: readonly Placement[] = [
  { x: -15, z: -72, rotation: TO_CAMERA },
  { x: 15, z: -62, rotation: TO_CAMERA },
  { x: -15, z: 72, rotation: TO_CAMERA },
  { x: 15, z: 62, rotation: TO_CAMERA },
]

export const POWER_LINE_X = -32
export const POLE_SPACING = 30
/** Pole positions along the line, matching PowerLine's spacing. */
export const POLES: readonly number[] = Array.from({ length: 9 }, (_, i) => -HALF_SIZE - POLE_SPACING + i * POLE_SPACING)

export type PropKind = 'cone' | 'can' | 'mailbox' | 'fence' | 'crate' | 'barrel'

export interface PropPlacement extends Placement {
  readonly kind: PropKind
}

const row = (kind: PropKind, x0: number, z0: number, dx: number, dz: number, n: number, rotation = 0): PropPlacement[] =>
  Array.from({ length: n }, (_, i) => ({ kind, x: x0 + dx * i, z: z0 + dz * i, rotation }))

/** Every loose object the car can knock about. */
export const PROPS: readonly PropPlacement[] = [
  // Depot Street west is closed: a line of cones nobody came back for.
  ...row('cone', -70, -3.6, 0, 1.8, 5),
  ...row('cone', -74, -2.7, 0, 1.8, 4),
  // Cans at the kerb outside the diner, drugstore, laundromat and motel.
  ...[[-FRONTAGE + 0.5, -9], [-FRONTAGE + 0.5, -27.5], [FRONTAGE - 0.5, -38], [FRONTAGE - 0.5, -28.5], [FRONTAGE - 0.5, 15], [FRONTAGE - 0.5, 46]].map(([x, z]) => ({ kind: 'can' as const, x: x!, z: z!, rotation: 0 })),
  // Mailboxes at the trailers.
  ...[-12, 0, 12].map((dx) => ({ kind: 'mailbox' as const, x: TRAILER_COURT.x + dx, z: TRAILER_COURT.z - 13, rotation: 0 })),
  // Picket fence along the front of the trailer court.
  ...row('fence', TRAILER_COURT.x - 18, TRAILER_COURT.z - 15, 2.1, 0, 17),
  // Crates and barrels behind the gas station and at the garage.
  ...row('crate', 26.5, -20, 0, 1.1, 3, 0.2),
  ...row('barrel', 27, -13, 0, 0.8, 3),
  ...row('barrel', 33, -36, 0.8, 0, 4),
  ...row('crate', -27, -16, 0, 1.2, 2, -0.3),
  // The drive-in's ticket lane.
  ...row('cone', DRIVE_IN.x + 18, DRIVE_IN.z - 9, 0, 2.2, 3),
]

/** Fixed colliders for the furniture: lamp posts and telegraph poles. */
export function furnitureColliders(): ColliderSpec[] {
  return [
    ...LAMPS.map((l): ColliderSpec => ({ kind: 'post', x: l.x, z: l.z, radius: 0.18 })),
    ...POLES.map((z): ColliderSpec => ({ kind: 'post', x: POWER_LINE_X, z, radius: 0.22 })),
    ...BILLBOARDS.flatMap((b) => [-3.2, 3.2].map((o): ColliderSpec => ({ kind: 'post', x: b.x + Math.cos(b.rotation) * o, z: b.z - Math.sin(b.rotation) * o, radius: 0.2 }))),
    // The parked twin Cadillac, the covered car, the phone booth, the bench and the Bells' mailbox.
    { kind: 'box', x: -11.4, z: -10.6, halfW: 0.95, halfD: 2.8, rotation: Math.PI / 2 + 0.08 },
    { kind: 'box', x: 11, z: 36, halfW: 1, halfD: 2.6, rotation: Math.PI / 2 },
    { kind: 'post', x: FRONTAGE + 1.2, z: -9, radius: 0.6 },
    { kind: 'post', x: -FRONTAGE + 0.7, z: -27, radius: 0.5 },
    { kind: 'post', x: -FRONTAGE - 0.5, z: 46, radius: 0.15 },
  ]
}
