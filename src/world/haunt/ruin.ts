// The town as back-door visitors find it: the same buildings, left to rot. Applied to every piece
// the architecture kit builds, so no building needs a ruined twin of its own.
// Deterministic: each piece's fate is hashed from where it stands, so the ruins never reshuffle.

import { Color, type Vector3 } from 'three'
import type { Decay, KitMaterial, SignSpec } from '../architecture/kit.ts'

/** A stable pseudo-random number in [0, 1) for a point in the town. */
function chance(x: number, y: number, z: number, salt = 0): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + salt * 4.13) * 43758.5453
  return n - Math.floor(n)
}

const SOOT = new Color('#16130f')
const scratch = new Color()

/** Fire-blackened and sun-bleached at once: darker, greyer, never the town's bright paint. */
function weather(color: string, amount: number): string {
  scratch.set(color)
  const grey = (scratch.r + scratch.g + scratch.b) / 3
  scratch.setRGB(scratch.r * 0.35 + grey * 0.65, scratch.g * 0.35 + grey * 0.65, scratch.b * 0.35 + grey * 0.65)
  return `#${scratch.lerp(SOOT, amount).getHexString()}`
}

const BOARD = '#3b2c1e'
const BROKEN_GLASS = '#070708'
const DEAD_NEON = '#2a1715'

export const RUIN: Decay = {
  piece(material: KitMaterial, color: string, c: Vector3) {
    const roll = chance(c.x, c.y, c.z)
    switch (material) {
      // Lit windows: boarded over, or black and broken. Not one light left behind the glass.
      case 'lit':
        return roll < 0.6 ? { material: 'planks', color: BOARD, tilt: (roll - 0.3) * 0.12 } : { material: 'glass', color: BROKEN_GLASS }
      case 'glass':
        return { material: 'glass', color: weather(color, 0.75) }
      // Neon tubes, dead. The motel's VACANCY ('neonAlways') still burns: the town's one welcome.
      case 'neon':
        return { material: 'trim', color: DEAD_NEON }
      // Roofs fall in: some pieces are gone, the rest sag.
      case 'roof':
        if (roll < 0.22) return null
        return { material, color: weather(color, 0.55), tilt: (roll - 0.5) * 0.14 }
      // Small fittings go missing, the rest hang off true.
      case 'trim':
      case 'chrome':
        if (roll < 0.1 && c.y > 1) return null
        return { material, color: weather(color, 0.5), tilt: roll < 0.25 ? (roll - 0.12) * 0.6 : 0 }
      case 'fabric':
        // Awnings rot through.
        if (roll < 0.35) return null
        return { material, color: weather(color, 0.6), tilt: (roll - 0.5) * 0.25 }
      // Walls: some panels have fallen out altogether, leaving the building open to the street.
      case 'stucco':
      case 'brick':
      case 'planks':
      case 'metal':
        if (roll < 0.2 && c.y > 0.8) return null
        return { material, color: weather(color, 0.6 + roll * 0.2), tilt: roll > 0.88 ? (roll - 0.94) * 0.6 : 0 }
      default:
        return { material, color: weather(color, 0.45 + roll * 0.2) }
    }
  },
  sign(spec: SignSpec): SignSpec {
    const roll = chance(spec.position.x, spec.position.y, spec.position.z, 7)
    // Every room number in the ruined motel reads the same.
    if (spec.lines.length === 1 && /^\d{1,2}$/.test(spec.lines[0]!)) return { ...spec, lines: ['404'], roll: (roll - 0.5) * 0.4 }
    // Only the motel's VACANCY keeps its light; every other sign is dead and hangs crooked.
    if (spec.always) return { ...spec, roll: (roll - 0.5) * 0.08 }
    return { ...spec, glow: 0, roll: (roll - 0.5) * 0.5, background: weather(spec.background, 0.5), ink: weather(spec.ink, 0.35) }
  },
}
