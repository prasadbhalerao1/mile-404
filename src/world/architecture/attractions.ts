// The pieces the homepage story turns on: the drive-in's projection booth and snack shack, WHM's
// transmitter yard, the motel's big rear sign, and the residential row. Built with the same kit.
// Anything that moves or switches (the beam, the beacon, the rotating antenna, the sign's words)
// is drawn separately by the story's set pieces; these are the solid parts.

import type { Kit } from './kit.ts'

const SLAB = '"Alfa Slab One", serif'

/** Local frame: front at z = 0, the building extending back into -z, centred on x. */
export function house(k: Kit, w: number, d: number, seed: number): void {
  const colors = ['#dcd3c0', '#c9d6cf', '#e2cdbb']
  const wall = colors[seed % colors.length]!
  const h = 2.9
  k.box('planks', 0, h / 2, -d / 2, w, h, d, wall)
  k.solid(0, -d / 2, w, d)
  // A low gabled roof, ridge along the front.
  const pitch = 0.42
  const slope = d / 2 / Math.cos(pitch)
  for (const side of [-1, 1]) k.box('roof', 0, h + Math.sin(pitch) * slope * 0.5, -d / 2 + (side * d) / 4, w + 0.6, 0.12, slope + 0.3, '#5a4a3e', side * pitch)
  // Gable ends.
  for (const x of [-w / 2, w / 2]) k.box('planks', x, h + 0.7, -d / 2, 0.1, 1.4, d * 0.55, wall)
  // Front door under a little porch roof, and two windows.
  k.box('planks', -w / 4, 1.05, 0.03, 0.95, 2.1, 0.06, '#5a3b2a')
  k.box('roof', -w / 4, 2.45, 0.6, 1.8, 0.08, 1.3, '#5a4a3e', -0.1)
  for (const x of [-w / 4 - 0.75, -w / 4 + 0.75]) k.box('trim', x, 1.2, 1.2, 0.08, 2.4, 0.08, '#e8e3d8')
  for (const x of [w / 8, w / 2.6]) {
    k.box('lit', x, 1.55, 0.03, 1.1, 1, 0.05)
    k.box('trim', x, 1.0, 0.1, 1.3, 0.08, 0.2, '#e8e3d8')
  }
  // Driveway and a picket fence along the front yard.
  k.box('concrete', w / 2.6, 0.02, 3.4, 2.6, 0.04, 6.8, '#bdb5a5')
  for (let x = -w / 2; x <= w / 2 - 2; x += 0.45) if (Math.abs(x - -w / 4) > 0.8) k.box('trim', x, 0.45, 4.6, 0.07, 0.9, 0.05, '#e8e3d8')
  k.box('trim', -0.9, 0.75, 4.6, w - 3.4, 0.06, 0.04, '#e8e3d8')
}

/** The projection booth, in the middle of the drive-in rows, its window toward the screen (-x). */
export function projectionBooth(k: Kit, x: number, z: number): void {
  k.at(x, z, 0, () => {
    k.box('stucco', 0, 1.6, 0, 3.6, 3.2, 4.4, '#e2d6bf')
    k.solid(0, 0, 3.6, 4.4)
    k.box('roof', 0, 3.25, 0, 4, 0.12, 4.8, '#4a423a')
    // The projector port, facing the screen, and the door on the road side.
    k.box('lit', -1.81, 2.3, 0.6, 0.04, 0.5, 0.7)
    k.box('lit', -1.81, 2.3, -0.6, 0.04, 0.5, 0.7)
    k.box('planks', 1.81, 1.05, 0, 0.05, 2.1, 0.95, '#3b2a1e')
    // The marquee strip on the roof.
    k.sign({ lines: ['PROJECTION'], background: '#1f2d5a', ink: '#ffd36b', font: SLAB, x: 0, y: 3.75, z: 0, turn: Math.PI / 2, size: [3.6, 0.7], glow: 0.8, delay: 3 })
  })
}

/** The snack shack by the drive-in entrance: popcorn, Coca-Cola, nobody behind the counter. */
export function snackShack(k: Kit, x: number, z: number): void {
  k.at(x, z, Math.PI / 2, () => {
    k.box('stucco', 0, 1.4, -1.4, 5, 2.8, 2.8, '#f0e6cf')
    k.solid(0, -1.4, 5, 2.8)
    k.box('roof', 0, 2.9, -1.2, 5.6, 0.1, 3.6, '#c8382f', -0.08)
    k.box('lit', 0, 1.55, 0.02, 3.6, 0.9, 0.04)
    k.box('trim', 0, 0.95, 0.25, 3.8, 0.1, 0.5, '#e8e3d8')
    k.sign({ lines: ['SNACKS · COLD DRINKS'], background: '#c8382f', ink: '#f2efe6', font: SLAB, x: 0, y: 3.35, z: 0.1, size: [4.4, 0.7], glow: 0.9, delay: 3 })
  })
}

/** WHM's transmitter yard: a chain-link fence round the mast, and the transmitter hut. */
export function transmitterYard(k: Kit, x: number, z: number): void {
  k.at(x, z, 0, () => {
    const half = 6
    for (let i = -half; i <= half; i += 2) {
      for (const [px, pz] of [[i, -half], [i, half], [-half, i], [half, i]] as const) {
        k.cylinder('metal', px, 1, pz, 0.04, 2, '#9a9a94', 6)
        k.post(px, pz, 0.08)
      }
    }
    for (const y of [0.15, 1.95]) {
      for (const s of [-half, half]) {
        k.box('metal', 0, y, s, half * 2, 0.04, 0.04, '#9a9a94')
        k.box('metal', s, y, 0, 0.04, 0.04, half * 2, '#9a9a94')
      }
    }
    // The transmitter hut against the yard's east fence, door toward Main Street.
    k.box('brick', half - 1.8, 1.4, 2.6, 3.2, 2.8, 2.8, '#c9b8a6')
    k.solid(half - 1.8, 2.6, 3.2, 2.8)
    k.box('roof', half - 1.8, 2.85, 2.6, 3.6, 0.1, 3.2, '#4a423a')
    k.box('planks', half - 0.18, 1.05, 2.6, 0.05, 2.1, 0.9, '#5a2a22')
    k.sign({ lines: ['DANGER · HIGH VOLTAGE'], background: '#e8e3d8', ink: '#a52d27', font: SLAB, x: half + 0.05, y: 2.3, z: 1.2, turn: Math.PI / 2, size: [1.6, 0.4] })
  })
}

/** The steel pylon of the motel's big rear sign, and the disconnect box at its foot. */
export function motelPylon(k: Kit, x: number, z: number): void {
  k.at(x, z, 0, () => {
    for (const px of [-1.4, 1.4]) {
      k.box('metal', px, 5, 0, 0.3, 10, 0.3, '#7d878a')
      k.post(px, 0, 0.3)
    }
    k.box('metal', 0, 9.6, 0, 3.4, 0.2, 0.3, '#7d878a')
    // The disconnect box: grey steel, a red-handled lever, a conduit up the leg.
    k.box('metal', -1.4, 1.3, 0.55, 0.7, 0.9, 0.35, '#6a706f')
    k.box('trim', -1.4, 1.3, 0.76, 0.12, 0.5, 0.08, '#a52d27')
    k.box('metal', -1.4, 5.4, 0.2, 0.08, 7.4, 0.08, '#5a5f5e')
  })
}
