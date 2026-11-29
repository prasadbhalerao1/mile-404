import { BUILDINGS, DRIVE_IN, FRONTAGE, MOTEL_ROOMS, TRAILER_COURT, WATER_TOWER, roomDoorZ, type Building, type Wall } from '../town.ts'
import { CAMERA_OFFSET } from '../camera.ts'
import { Kit, type Decay } from './kit.ts'

/** Free-standing signs face the camera, which looks in from the south-east and never turns. */
const TO_CAMERA = Math.atan2(CAMERA_OFFSET.x, CAMERA_OFFSET.z)

// Hollow Mile, 1961, built from the kit. Local frame for every building: the front faces +z,
// the facade spans x in [-w/2, w/2], the body runs back to z = -d, the ground is y = 0.

const SLAB = '"Alfa Slab One", serif'
const SCRIPT = '"Yellowtail", cursive'
const SANS = '"Overpass Variable", sans-serif'
const CREAM = '#f1e9d6'
const RED = '#a52d27'
const INK = '#2b2926'

function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

/** Enter a building's local frame, so its front faces the street it was placed on. */
function frame(k: Kit, b: Building, build: (w: number, d: number) => void): void {
  const cx = (b.x0 + b.x1) / 2
  const cz = (b.z0 + b.z1) / 2
  const along = b.z1 - b.z0
  const across = b.x1 - b.x0
  if (b.faces === 'east') k.at(b.x1, cz, Math.PI / 2, () => build(along, across))
  else if (b.faces === 'west') k.at(b.x0, cz, -Math.PI / 2, () => build(along, across))
  else if (b.faces === 'north') k.at(cx, b.z1, 0, () => build(across, along))
  else k.at(cx, b.z0, Math.PI, () => build(across, along))
}

interface Storefront {
  readonly wall: Wall
  readonly color: string
  readonly trim: string
  readonly h: number
  readonly storeys: 1 | 2
  readonly parapet: 'flat' | 'stepped' | 'peaked'
  readonly awning?: { readonly color: string; readonly stripe?: string }
  readonly door?: number
  readonly sign: { readonly lines: readonly string[]; readonly background: string; readonly ink: string; readonly font?: string; readonly border?: string; readonly glow?: number }
  /** A sign hung at right angles to the street, readable from up the road. */
  readonly blade?: readonly string[]
  readonly seed: number
}

/** The kit's main piece: a 1950s commercial front with shop windows, a door, parapet and roof. */
function storefront(k: Kit, w: number, d: number, s: Storefront): void {
  const random = seeded(s.seed)
  const { h, trim } = s
  k.box(s.wall, 0, h / 2, -d / 2, w, h, d, s.color)
  k.solid(0, -d / 2, w, d)

  // Parapet: a false front taller than the roof, the silhouette of every Main Street.
  const p = 0.9
  k.box(s.wall, 0, h + p / 2, -0.15, w, p, 0.3, s.color)
  k.box('trim', 0, h + p + 0.06, -0.15, w + 0.2, 0.12, 0.46, trim)
  for (const side of [-1, 1]) k.box(s.wall, side * (w / 2 - 0.15), h + 0.3, -d / 2, 0.3, 0.6, d, s.color)
  if (s.parapet === 'stepped') {
    k.box(s.wall, 0, h + p + 0.5, -0.15, w * 0.42, 1, 0.3, s.color)
    k.box('trim', 0, h + p + 1.06, -0.15, w * 0.42 + 0.2, 0.12, 0.46, trim)
  } else if (s.parapet === 'peaked') {
    for (let tier = 1; tier <= 3; tier++) {
      const tw = w * (0.75 - tier * 0.18)
      k.box(s.wall, 0, h + p + tier * 0.4 - 0.2, -0.15, tw, 0.4, 0.3, s.color)
    }
    k.box('trim', 0, h + p + 1.26, -0.15, w * 0.25, 0.12, 0.46, trim)
  }

  // Roof: tar, with vents and a swamp cooler.
  k.box('roof', 0, h + 0.04, -d / 2, w - 0.6, 0.08, d - 0.6, '#4a423a')
  k.cylinder('metal', -w * 0.2, h + 0.5, -d * 0.6, 0.18, 1, '#9a948a')
  k.box('metal', w * 0.18, h + 0.55, -d * 0.45, 1.3, 1, 1.1, '#b8b2a5')
  if (random() > 0.5) k.cylinder('metal', w * 0.3, h + 0.35, -d * 0.8, 0.28, 0.6, '#8d877c', 10, 0.1)

  // Ground floor: kickplate, shop windows in frames, transom band.
  const doorX = s.door ?? 0
  const glassTop = 3
  k.box('trim', 0, 0.3, 0.04, w - 0.4, 0.6, 0.1, shade(trim))
  k.box('trim', 0, glassTop + 0.15, 0.06, w - 0.2, 0.3, 0.14, trim)
  const panes = Math.max(2, Math.round((w - 1.6) / 1.7))
  const span = (w - 0.8) / panes
  for (let i = 0; i < panes; i++) {
    const x = -w / 2 + 0.4 + span * (i + 0.5)
    if (Math.abs(x - doorX) < 0.9) continue
    k.box(random() > 0.35 ? 'lit' : 'glass', x, 1.8, 0.03, span - 0.12, 2.4, 0.05)
    k.box('trim', x + span / 2, 1.8, 0.07, 0.1, 2.4, 0.1, trim)
  }
  // The door, set back in a recess with side jambs.
  k.box('planks', doorX, 1.15, 0.02, 1.1, 2.3, 0.06, '#5a3d2b')
  k.box('lit', doorX, 1.7, 0.06, 0.6, 0.8, 0.02)
  for (const side of [-1, 1]) k.box('trim', doorX + side * 0.62, 1.2, 0.18, 0.14, 2.4, 0.36, trim)
  k.box('concrete', doorX, 0.08, 0.5, 1.6, 0.16, 0.6, '#b9b2a2')

  // Upper storey: sash windows with sills and lintels.
  if (s.storeys === 2) {
    const count = Math.max(2, Math.floor(w / 2.4))
    for (let i = 0; i < count; i++) {
      const x = -w / 2 + (w / count) * (i + 0.5)
      const y = h * 0.7
      k.box(random() > 0.6 ? 'lit' : 'glass', x, y, 0.03, 0.95, 1.4, 0.05)
      k.box('trim', x, y - 0.78, 0.1, 1.2, 0.1, 0.2, trim)
      k.box('trim', x, y + 0.78, 0.08, 1.15, 0.14, 0.16, trim)
    }
  }

  // Awning: canvas on a slope, striped, with a scalloped valance read as a flat band.
  if (s.awning) {
    const aw = w - 0.6
    k.box('fabric', 0, 3.2, 0.8, aw, 0.05, 1.7, s.awning.color, 0.28)
    if (s.awning.stripe) {
      for (let x = -aw / 2 + 0.3; x < aw / 2; x += 0.9) k.box('fabric', x, 3.22, 0.8, 0.45, 0.05, 1.7, s.awning.stripe, 0.28)
    }
    k.box('fabric', 0, 2.82, 1.62, aw, 0.3, 0.04, s.awning.color)
  }

  // The name over the door, and sometimes a blade sign for traffic.
  const signY = s.storeys === 2 ? h * 0.7 + 1.25 : Math.min(h - 0.5, glassTop + 0.95)
  k.sign({ ...s.sign, font: s.sign.font ?? SLAB, x: 0, y: s.storeys === 2 ? h + 0.35 : signY, z: 0.12, size: [Math.min(w * 0.78, 9), 0.95], glow: s.sign.glow, delay: 2 })
  if (s.blade) {
    k.box('metal', w / 2 - 0.5, 4.2, 0.6, 0.05, 0.05, 1.2, '#3a3733')
    k.sign({ lines: s.blade, background: s.sign.background, ink: s.sign.ink, font: SLAB, border: s.sign.ink, x: w / 2 - 0.5, y: 3.8, z: 1.1, turn: Math.PI / 2, size: [1.4, 0.7], glow: 0.5, delay: 3 })
  }

  // The back: a service door and a rusted downpipe.
  k.box('planks', w * 0.25, 1.1, -d - 0.03, 1, 2.2, 0.06, '#4a3a2c')
  k.cylinder('metal', -w / 2 + 0.3, h / 2, -d - 0.1, 0.07, h, '#6e5a48', 6)
}

const shade = (hex: string): string => {
  const n = parseInt(hex.slice(1), 16)
  const f = (v: number): string => Math.round(v * 0.7).toString(16).padStart(2, '0')
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`
}

/** Bell's Diner: streamline moderne, stainless steel and red stripes, a pylon sign with an arrow. */
function diner(k: Kit, w: number, d: number): void {
  const h = 4.6
  const r = 1.6
  k.box('chrome', 0, h / 2, -(d + r) / 2, w, h, d - r, '#d6d8d8')
  k.box('chrome', 0, h / 2, -r / 2, w - 2 * r, h, r, '#d6d8d8')
  for (const side of [-1, 1]) k.cylinder('chrome', side * (w / 2 - r), h / 2, -r, r, h, '#d6d8d8', 20)
  k.solid(0, -d / 2, w, d)
  // Red bands wrap the front, the ribbon of windows between them.
  for (const y of [0.9, 3.35]) {
    k.box('trim', 0, y, 0.02, w - 2 * r, 0.32, 0.06, RED)
    for (const side of [-1, 1]) k.box('trim', side * (w / 2 + 0.02), y, -(d + r) / 2, 0.06, 0.32, d - r, RED)
  }
  k.box('lit', 0, 2.2, 0.03, w - 2 * r - 0.4, 1.5, 0.05)
  for (const side of [-1, 1]) k.box('lit', side * (w / 2 + 0.03), 2.2, -d * 0.45, 0.05, 1.5, d * 0.5)
  for (let x = -w / 2 + r + 0.6; x < w / 2 - r; x += 1.4) k.box('chrome', x, 2.2, 0.07, 0.06, 1.5, 0.04, '#eeeeee')
  // Roof lip, clerestory and entrance vestibule.
  k.box('trim', 0, h + 0.1, -d / 2, w + 0.5, 0.2, d + 0.4, '#e8e2d4')
  k.box('chrome', 0, h + 0.5, -d * 0.55, w * 0.6, 0.6, d * 0.4, '#c4c8c9')
  k.box('chrome', 0, 1.6, 0.9, 2.6, 3.2, 1.8, '#cfd2d3')
  k.box('lit', 0, 1.3, 1.82, 1.2, 2.4, 0.04)
  k.box('concrete', 0, 0.1, 2.3, 3, 0.2, 1.2, '#bdb6a6')
  k.solid(0, 0.9, 2.6, 1.8)
  k.sign({ lines: ['DINER'], background: RED, ink: CREAM, font: SLAB, x: 0, y: 3.6, z: 1.82, size: [2.4, 0.7], glow: 1.2, delay: 0 })
  // The clock in the window has said 17:17 since 1961.
  k.sign({ lines: ['17:17'], background: '#1d1b19', ink: '#ffcf7a', font: SANS, x: 3.2, y: 2.6, z: 0.08, size: [1.1, 0.45], glow: 1.5, delay: 0 })
  // The pylon by the sidewalk: the sign people stopped for.
  k.at(w / 2 - 1, 5.6, 0, () => {
    for (const x of [-0.5, 0.5]) k.cylinder('trim', x, 4, 0, 0.12, 8, '#e8e0cf')
    k.post(0, 0, 0.8)
    k.sign({ lines: ["BELL'S", 'DINER'], background: RED, ink: CREAM, font: SCRIPT, border: CREAM, x: 0, y: 7.2, z: 0.1, size: [4.2, 2.4], glow: 1.4, delay: 0 })
    k.sign({ lines: ['OPEN 24 HOURS'], background: CREAM, ink: RED, font: SLAB, x: 0, y: 5.5, z: 0.1, size: [3.6, 0.7], glow: 0.8, delay: 0 })
    // Neon arrow pointing at the door.
    k.tube('neon', -2.6, 4.6, 0.25, 0.06, 2.4, '#ff3b5c')
    k.box('neon', -3.75, 4.85, 0.25, 0.08, 0.6, 0.08, '#ff3b5c', 0, -0.8)
    k.box('neon', -3.75, 4.35, 0.25, 0.08, 0.6, 0.08, '#ff3b5c', 0, 0.8)
    for (const [x, y, len] of [[-2.1, 8.5, 4.4], [-2.1, 5.9, 4.4]] as const) k.tube('neon', x + 2.1, y, 0.2, 0.05, len, '#5cf2ff')
  })
}

/** The Milepost Motel: one long low block of rooms under a walkway roof. */
function motelRooms(k: Kit, w: number, d: number, centreZ: number): void {
  const h = 4.2
  k.box('stucco', 0, h / 2, -d / 2, w, h, d, '#efe3c6')
  k.solid(0, -d / 2, w, d)
  k.box('roof', 0, h + 0.1, -d / 2 + 1.2, w + 0.6, 0.2, d + 2.6, '#6b5a48')
  k.box('trim', 0, h - 0.1, 2.5, w + 0.6, 0.3, 0.12, '#2f5d4a')
  k.box('concrete', 0, 0.09, 1.3, w, 0.18, 2.6, '#c9c1ae')
  for (let x = -w / 2 + 0.4; x <= w / 2; x += 4.4) {
    k.cylinder('trim', x, h / 2, 2.4, 0.08, h, '#e8e0cf', 8)
    k.post(x, 2.4, 0.2)
  }
  MOTEL_ROOMS.forEach((number, i) => {
    // Local x runs north here: the room's door sits at its world z.
    const x = roomDoorZ(i) - centreZ
    const is404 = number === 404
    k.box('planks', x, 1.1, 0.03, 1.05, 2.2, 0.06, is404 ? '#7a2a24' : '#2f5d4a')
    k.box('trim', x, 1.15, 0.06, 1.25, 2.4, 0.03, '#e8e0cf')
    k.box(is404 || i % 2 === 0 ? 'lit' : 'glass', x + 1.7, 1.55, 0.03, 1.6, 1.05, 0.05)
    k.sign({ lines: [String(number)], background: '#e9dfc6', ink: INK, font: SANS, x, y: 2.5, z: 0.08, size: [0.5, 0.22] })
    // A lawn chair outside each door, as if someone just stood up.
    k.box('metal', x - 1.1, 0.45, 1.2, 0.55, 0.06, 0.55, '#7fa89a')
    k.box('metal', x - 1.1, 0.75, 0.95, 0.55, 0.6, 0.05, '#7fa89a', -0.25)
  })
  k.box('metal', w / 2 - 1.2, 0.7, 0.6, 1, 1.4, 0.7, '#dfe3e1')
  k.sign({ lines: ['ICE'], background: '#2f6f9a', ink: '#ffffff', font: SLAB, x: w / 2 - 1.2, y: 1.1, z: 0.97, size: [0.6, 0.3] })
}

function motelOffice(k: Kit, w: number, d: number): void {
  const h = 4.4
  k.box('stucco', 0, h / 2, -d / 2, w, h, d, '#efe3c6')
  k.solid(0, -d / 2, w, d)
  // A butterfly roof, the motel's one flourish.
  for (const side of [-1, 1]) k.box('roof', side * w * 0.25, h + 0.35, -d / 2, w / 2 + 0.6, 0.16, d + 1.6, '#2f5d4a', 0, side * 0.16)
  k.box('lit', 0, 1.8, 0.03, w - 1.4, 2.4, 0.05)
  k.box('planks', -w / 2 + 1, 1.15, 0.05, 1.1, 2.3, 0.06, '#2f5d4a')
  k.sign({ lines: ['OFFICE'], background: '#2f5d4a', ink: CREAM, font: SLAB, x: 0, y: 3.5, z: 0.08, size: [2.4, 0.6], glow: 0.9, delay: 1 })
}

/** The motel's googie sign on the corner, and its VACANCY that has never switched off. */
function motelSign(k: Kit, x: number, z: number): void {
  k.at(x, z, TO_CAMERA, () => {
    k.cylinder('metal', 0, 5, -0.2, 0.18, 10, '#8a8a86')
    k.post(0, 0, 0.4)
    k.sign({ lines: ['MILEPOST', 'MOTEL'], background: '#2f5d4a', ink: CREAM, font: SLAB, border: '#d7a94a', x: 0, y: 8.2, z: 0.15, size: [4.6, 2.4], glow: 1.1, delay: 1 })
    k.sign({ lines: ['VACANCY'], background: '#1a1715', ink: '#ff4a5a', font: SLAB, x: 0.4, y: 6.3, z: 0.15, size: [3, 0.8], glow: 1.6, always: true })
    // A starburst on top: neon rods radiating from a ball.
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI
      k.box('neon', 0, 10.2, 0.15, 0.06, 1.6, 0.06, '#ffd36b', 0, a)
    }
    k.box('neonAlways', 0.4, 5.78, 0.18, 3.1, 0.05, 0.05, '#ff4a5a')
  })
}

/** WHM radio: brick art deco with fins, and a lattice mast with a red light on top. */
function radioStation(k: Kit, w: number, d: number): void {
  const h = 6
  k.box('brick', 0, h / 2, -d / 2, w, h, d, '#ffffff')
  k.solid(0, -d / 2, w, d)
  k.box('roof', 0, h + 0.04, -d / 2, w - 0.5, 0.08, d - 0.5, '#4a423a')
  // Stepped deco tower over the entrance, flanked by vertical fins.
  k.box('stucco', 0, h + 0.9, -0.6, 3.6, 1.8, 1.2, '#e8dcc0')
  k.box('stucco', 0, h + 2.1, -0.6, 2.2, 0.6, 1, '#e8dcc0')
  for (const x of [-2.4, -1.6, 1.6, 2.4]) k.box('stucco', x, h / 2 + 0.5, 0.15, 0.3, h + 1, 0.3, '#e8dcc0')
  k.box('lit', 0, 2.6, 0.03, 2.4, 1, 0.05)
  k.box('planks', 0, 1.15, 0.03, 1.3, 2.3, 0.06, '#3b2a1e')
  for (const x of [-3.6, 3.6]) k.box('glass', x, 2.6, 0.03, 1.6, 1.6, 0.05)
  k.sign({ lines: ['WHM'], background: '#e8dcc0', ink: RED, font: SLAB, x: 0, y: h + 1, z: 0.02, size: [3, 1.2], glow: 0.6, delay: 2 })
  k.sign({ lines: ['FORTY POINT FOUR'], background: INK, ink: '#ffcf7a', font: SANS, x: 0, y: 4, z: 0.2, size: [3.2, 0.5], glow: 1.2, delay: 2 })
}

function radioMast(k: Kit, x: number, z: number): void {
  k.at(x, z, 0, () => {
    const height = 34
    const legs = [0, 1, 2].map((i) => [Math.cos((i * 2 * Math.PI) / 3) * 0.7, Math.sin((i * 2 * Math.PI) / 3) * 0.7] as const)
    for (const [lx, lz] of legs) k.cylinder('metal', lx, height / 2, lz, 0.06, height, '#b8b2a6', 6, 0.035)
    for (let y = 1; y < height; y += 1.8) {
      for (let i = 0; i < 3; i++) {
        const [ax, az] = legs[i]!
        const [bx, bz] = legs[(i + 1) % 3]!
        const len = Math.hypot(bx - ax, bz - az)
        k.at((ax + bx) / 2, (az + bz) / 2, -Math.atan2(bz - az, bx - ax), () => k.box('metal', 0, y, 0, len, 0.04, 0.04, i === 0 && Math.floor(y / 1.8) % 2 ? RED : '#d8d0c0', 0, 0.6))
      }
    }
    k.post(0, 0, 1.1)
  })
}

/** Bell's Service: an oblong box with two bays, a canopy over three pumps, prices from 1961. */
function gasStation(k: Kit, w: number, d: number): void {
  const h = 4.2
  k.box('stucco', 0, h / 2, -d / 2, w, h, d, '#f2eee4')
  k.solid(0, -d / 2, w, d)
  k.box('trim', 0, h - 0.5, 0.04, w, 0.5, 0.1, RED)
  k.box('roof', 0, h + 0.05, -d / 2, w - 0.4, 0.1, d - 0.4, '#4a423a')
  for (const x of [-2.6, 0.4]) {
    k.box('metal', x, 1.6, 0.03, 2.6, 3.2, 0.06, '#c9c4b8')
    for (let y = 0.3; y < 3.2; y += 0.32) k.box('metal', x, y, 0.07, 2.6, 0.03, 0.02, '#a8a296')
  }
  k.box('lit', 3.4, 1.8, 0.03, 2.4, 2, 0.05)
  k.sign({ lines: ["BELL'S SERVICE"], background: CREAM, ink: RED, font: SLAB, x: 0, y: h + 0.4, z: 0.1, size: [6, 0.8], glow: 0.8, delay: 1 })
  // Canopy and pump island out front.
  k.box('metal', 0, 4.5, 4.6, 7.5, 0.25, 5.6, '#d8d2c4')
  k.box('trim', 0, 4.3, 7.4, 7.6, 0.3, 0.1, RED)
  for (const x of [-3.2, 3.2]) {
    k.box('trim', x, 2.2, 6.6, 0.3, 4.4, 0.3, '#e8e0cf')
    k.post(x, 6.6, 0.3)
  }
  k.box('concrete', 0, 0.12, 4.6, 6.4, 0.24, 1.2, '#bdb6a6')
  for (const x of [-2.2, 0, 2.2]) {
    k.box('trim', x, 0.95, 4.6, 0.6, 1.5, 0.45, x === 0 ? '#2f5d4a' : RED)
    k.cylinder('lit', x, 1.95, 4.6, 0.2, 0.4, '#ffffff', 12)
    k.post(x, 4.6, 0.45)
  }
  k.light(0, 4.2, 4.6, '#fff1d0', 18, 12)
  // Turned from the station's frame (facing west) to face the camera.
  k.at(-w / 2 + 0.5, 8.6, TO_CAMERA + Math.PI / 2, () => {
    k.cylinder('metal', 0, 3.5, -0.2, 0.14, 7, '#8a8a86')
    k.post(0, 0, 0.35)
    k.sign({ lines: ['REGULAR 31¢', 'ETHYL 34¢'], background: CREAM, ink: INK, font: SLAB, border: RED, x: 0, y: 6.2, z: 0.12, size: [2.8, 1.4], glow: 0.7, delay: 1 })
  })
}

/** The church: white clapboard, a steep gable, and a steeple clock stopped at 17:17. */
function church(k: Kit, w: number, d: number): void {
  const h = 5.2
  k.box('planks', 0, h / 2, -d / 2, w * 0.7, h, d, '#d6d0c2')
  k.solid(0, -d / 2, w * 0.7, d)
  const half = (w * 0.7) / 2
  const pitch = 0.62
  const slope = half / Math.cos(pitch) + 0.4
  for (const side of [-1, 1]) k.box('roof', side * half * 0.5, h + Math.tan(pitch) * half * 0.5, -d / 2, slope, 0.18, d + 0.6, '#3f3a36', 0, -side * pitch)
  for (const z of [-0.02, -d + 0.02]) k.box('planks', 0, h + 1, z, half * 1.2, 1.9, 0.04, '#ece6da')
  // Tall windows down both sides, lit at night with no service on.
  for (let z = -2; z > -d + 1; z -= 2.6) for (const side of [-1, 1]) k.box('lit', side * (half + 0.03), 2.6, z, 0.05, 2.4, 0.8)
  // Steeple: tower, belfry and spire.
  k.box('planks', 0, h / 2 + 1.4, 1.2, 2.8, h + 2.8, 2.4, '#ece6da')
  k.solid(0, 1.2, 2.8, 2.4)
  k.box('roof', 0, h + 3.4, 1.2, 3, 0.2, 2.6, '#3f3a36')
  for (const [x, z] of [[-1.1, 0.2], [1.1, 0.2], [-1.1, 2.2], [1.1, 2.2]] as const) k.box('trim', x, h + 4.3, z, 0.18, 1.6, 0.18, '#ece6da')
  k.box('roof', 0, h + 5.2, 1.2, 2.9, 0.2, 2.6, '#3f3a36')
  k.cylinder('roof', 0, h + 7.6, 1.2, 1.7, 4.6, '#3f3a36', 4, 0.02)
  k.sign({ lines: ['17:17'], background: '#f6f1e4', ink: INK, font: SLAB, border: INK, x: 0, y: h + 2.1, z: 2.42, size: [1.4, 1.4] })
  k.box('planks', 0, 1.3, 2.42, 1.6, 2.6, 0.06, '#5a3d2b')
  k.box('concrete', 0, 0.1, 3.2, 3, 0.2, 1.4, '#bdb6a6')
  k.sign({ lines: ['FIRST CHURCH', 'ALL WELCOME · ALWAYS'], background: '#2b2926', ink: '#f1e9d6', font: SANS, x: 3.6, y: 1.3, z: 4.6, size: [2.2, 1] })
}

/** The graveyard behind the church: older than the town, and still taking new names. */
function graveyard(k: Kit, x0: number, z0: number): void {
  const random = seeded(1717)
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 6; col++) {
      if (random() < 0.15) continue
      const x = x0 + col * 2.4 + (random() - 0.5) * 0.5
      const z = z0 + row * 2.6 + (random() - 0.5) * 0.4
      const lean = (random() - 0.5) * 0.2
      k.at(x, z, Math.PI / 2 + (random() - 0.5) * 0.15, () => {
        k.box('concrete', 0, 0.5, 0, 0.7, 1, 0.16, '#9d988c', lean)
        if (random() > 0.6) k.box('concrete', 0, 1.1, 0, 0.16, 0.6, 0.16, '#9d988c')
      })
    }
  }
  // Iron railings round it.
  for (let i = 0; i <= 30; i++) {
    k.cylinder('metal', x0 - 1.6 + i * 0.5, 0.6, z0 - 2, 0.025, 1.2, '#2a2826', 4)
    k.cylinder('metal', x0 - 1.6 + i * 0.5, 0.6, z0 + 13.2, 0.025, 1.2, '#2a2826', 4)
  }
  for (const z of [z0 - 2, z0 + 13.2]) k.tube('metal', x0 + 5.9, 1.1, z, 0.03, 15, '#2a2826')
}

function waterTower(k: Kit): void {
  k.at(WATER_TOWER.x, WATER_TOWER.z, 0, () => {
    const top = 15
    for (const [x, z] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]] as const) {
      k.cylinder('metal', x, top / 2, z, 0.18, top, '#8f9aa0', 8)
      k.post(x, z, 0.35)
    }
    for (const y of [4, 9]) {
      k.box('metal', 0, y, -2.4, 4.8, 0.1, 0.1, '#8f9aa0')
      k.box('metal', 0, y, 2.4, 4.8, 0.1, 0.1, '#8f9aa0')
      k.box('metal', -2.4, y, 0, 0.1, 0.1, 4.8, '#8f9aa0')
      k.box('metal', 2.4, y, 0, 0.1, 0.1, 4.8, '#8f9aa0')
    }
    k.cylinder('metal', 0, top + 2.4, 0, 3.6, 4.8, '#b9c3c6', 24)
    k.cylinder('metal', 0, top + 5.6, 0, 3.8, 1.6, '#9aa5a8', 24, 0.3)
    k.cylinder('metal', 0, top + 0.1, 0, 3.9, 0.25, '#7d878a', 24)
    k.sign({ lines: ['HOLLOW MILE'], background: '#b9c3c6', ink: '#2f4f6a', font: SLAB, x: 3.62, y: top + 2.5, z: 0, turn: Math.PI / 2, size: [5, 1.4] })
    k.sign({ lines: ['HOLLOW MILE'], background: '#b9c3c6', ink: '#2f4f6a', font: SLAB, x: 0, y: top + 2.5, z: -3.62, turn: Math.PI, size: [5, 1.4] })
  })
}

/** The Starlight Drive-In: a screen still showing the opening of Interstate 40. */
function driveIn(k: Kit): void {
  k.at(DRIVE_IN.x - 12, DRIVE_IN.z, Math.PI / 2, () => {
    k.box('planks', 0, 6.5, -0.6, 17, 9, 0.6, '#d8d0bf')
    for (const x of [-7, -2.4, 2.4, 7]) {
      k.box('planks', x, 4, -1.6, 0.35, 8, 0.35, '#7a6650', 0.25)
      k.cylinder('planks', x, 5.5, -0.9, 0.18, 11, '#7a6650', 6)
    }
    k.solid(0, -0.8, 17, 1.4)
    // The frame it has shown since the night of 17 November 1961.
    k.sign({ lines: ['INTERSTATE 40 · GRAND OPENING', 'NOVEMBER 17 1961'], background: '#2a2724', ink: '#d9d2c0', font: '"Courier Prime", monospace', x: 0, y: 6.5, z: -0.28, size: [15, 3.75], glow: 0.9, always: true })
  })
  // Speaker posts in rows, each with its speaker still hanging.
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 6; i++) {
      const x = DRIVE_IN.x - 4 + row * 5
      const z = DRIVE_IN.z - 12 + i * 4.8
      k.cylinder('metal', x, 0.6, z, 0.05, 1.2, '#6e6a62', 6)
      k.box('metal', x, 1.2, z + 0.15, 0.24, 0.2, 0.12, '#4a4741')
      k.post(x, z, 0.12)
    }
  }
  k.at(DRIVE_IN.x + 14, DRIVE_IN.z - 14, TO_CAMERA, () => {
    k.box('stucco', 0, 1.3, -1, 2.4, 2.6, 2, '#e9dcc0')
    k.box('lit', 0, 1.5, 0.02, 1.4, 0.9, 0.04)
    k.solid(0, -1, 2.4, 2)
    k.cylinder('metal', 3, 3, 0, 0.12, 6, '#8a8a86')
    k.post(3, 0, 0.3)
    k.sign({ lines: ['STARLIGHT DRIVE-IN', 'TONIGHT: THE LAST TRANSMISSION'], background: '#1f2d5a', ink: '#ffd36b', font: SLAB, border: '#ffd36b', x: 3, y: 5.2, z: 0.14, size: [4.6, 1.5], glow: 1.2, delay: 3 })
  })
}

/** Trailer court east of town: rounded aluminium trailers, awnings, a washing line. */
function trailerCourt(k: Kit): void {
  const random = seeded(61)
  const spots = [[-12, -8], [-12, 4], [0, -8], [0, 6], [12, -6]] as const
  spots.forEach(([dx, dz], i) => {
    k.at(TRAILER_COURT.x + dx, TRAILER_COURT.z + dz, (random() - 0.5) * 0.3, () => {
      const color = ['#d9d4c7', '#c7d6d0', '#e3d3b4', '#cfd3d8', '#e4cfc4'][i]!
      k.box('metal', 0, 1.4, 0, 8, 2, 2.6, color)
      k.tube('metal', 0, 2.4, 0, 1.3, 8, color, false, 10)
      k.box('trim', 0, 1.2, 1.32, 8.02, 0.3, 0.04, '#5f8a9a')
      k.box('lit', 1.6, 1.6, 1.33, 1.2, 0.7, 0.04)
      k.box('lit', -2.4, 1.6, 1.33, 0.8, 0.7, 0.04)
      k.box('fabric', -0.5, 2.2, 2.3, 3.4, 0.05, 1.8, i % 2 ? '#c8553d' : '#4f7f6a', -0.2)
      for (const x of [-2.2, 1.2]) k.cylinder('metal', x, 1.1, 3.1, 0.03, 2.2, '#8a8a86', 6)
      k.solid(0, 0, 8, 2.8)
    })
  })
  // A washing line between two trailers, the clothes still out.
  const lx = TRAILER_COURT.x - 6
  k.tube('metal', lx, 2, TRAILER_COURT.z - 1, 0.01, 10, '#cfcac0')
  for (let i = 0; i < 6; i++) k.box('fabric', lx - 4 + i * 1.6, 1.6, TRAILER_COURT.z - 1, 0.7, 0.8, 0.02, ['#e8e3d8', '#9fb7c9', '#e8e3d8', '#d98f7a', '#f0e6c8', '#9fb7c9'][i])
}

/** The secondary row: same kit, different faces. */
const STOREFRONTS: Record<string, Storefront> = {
  bank: { wall: 'stucco', color: '#e0d6c2', trim: '#8c7f6a', h: 7.5, storeys: 2, parapet: 'peaked', door: 0, seed: 3, sign: { lines: ['FIRST BANK OF HOLLOW MILE'], background: '#e0d6c2', ink: INK } },
  bureau: { wall: 'stucco', color: '#e4d6b8', trim: RED, h: 6, storeys: 1, parapet: 'stepped', awning: { color: RED, stripe: CREAM }, door: -2, seed: 5, sign: { lines: ['TOURISM BUREAU'], background: CREAM, ink: RED }, blade: ['WELCOME'] },
  barber: { wall: 'stucco', color: '#c9d8d6', trim: '#2f4f6a', h: 4.6, storeys: 1, parapet: 'flat', awning: { color: '#2f4f6a', stripe: '#e8e3d8' }, door: 1.6, seed: 7, sign: { lines: ['BARBER'], background: '#e8e3d8', ink: '#2f4f6a' } },
  hardware: { wall: 'brick', color: '#ffffff', trim: '#3d4a3a', h: 6.8, storeys: 2, parapet: 'stepped', awning: { color: '#3d6a4a' }, door: 2.5, seed: 9, sign: { lines: ['HARDWARE · PAINT · TOOLS'], background: '#3d4a3a', ink: CREAM }, blade: ['TOOLS'] },
  drugstore: { wall: 'brick', color: '#e8c9b4', trim: '#2f5d4a', h: 6.4, storeys: 2, parapet: 'flat', awning: { color: '#2f5d4a', stripe: CREAM }, door: -3, seed: 11, sign: { lines: ['DRUGS · SODA FOUNTAIN'], background: CREAM, ink: '#2f5d4a', glow: 0.7 }, blade: ['SODA'] },
  laundromat: { wall: 'stucco', color: '#d8e2e6', trim: '#4f7f9a', h: 4.8, storeys: 1, parapet: 'flat', door: 3, seed: 13, sign: { lines: ['WASHATERIA · 25¢'], background: '#4f7f9a', ink: '#ffffff', glow: 0.9 } },
  feedstore: { wall: 'planks', color: '#9a6a4a', trim: '#e8e0cf', h: 6, storeys: 1, parapet: 'peaked', door: 0, seed: 15, sign: { lines: ['FEED & SEED'], background: '#e8e0cf', ink: '#6a3a2a' } },
  garage: { wall: 'metal', color: '#b8b4aa', trim: '#6a5a4a', h: 5, storeys: 1, parapet: 'flat', door: 3, seed: 17, sign: { lines: ['AUTO REPAIR'], background: '#e8e0cf', ink: INK } },
}

/** Build the whole town once. Returns merged geometry per material, signs, lights and colliders. */
export function buildTown(decay?: Decay): Kit {
  const k = new Kit(decay)
  for (const b of BUILDINGS) {
    frame(k, b, (w, d) => {
      const spec = STOREFRONTS[b.id]
      if (spec) storefront(k, w, d, spec)
      else if (b.id === 'diner') diner(k, w, d)
      else if (b.id === 'motel') motelRooms(k, w, d, (b.z0 + b.z1) / 2)
      else if (b.id === 'motel-office') motelOffice(k, w, d)
      else if (b.id === 'radio') radioStation(k, w, d)
      else if (b.id === 'gas') gasStation(k, w, d)
      else if (b.id === 'church') church(k, w, d)
    })
  }
  // The barber's pole: red, white and blue bands.
  k.at(-FRONTAGE + 0.3, 9.2, 0, () => {
    for (let i = 0; i < 6; i++) k.cylinder('trim', 0, 1.4 + i * 0.22, 0, 0.11, 0.22, ['#c8382f', '#f2efe6', '#2f4f9a'][i % 3])
    k.cylinder('chrome', 0, 2.8, 0, 0.14, 0.12, '#dddddd')
    k.post(0, 0, 0.2)
  })
  motelSign(k, FRONTAGE + 1, 15.2)
  radioMast(k, -34, 37)
  graveyard(k, -44, 52)
  waterTower(k)
  driveIn(k)
  trailerCourt(k)
  return k
}

const towns = new Map<Decay | undefined, Kit>()

/**
 * The town is built once per visit and shared by the renderer and the physics world. A decayed
 * variant (the ruined back-door town) is built separately; its walls stand exactly where they did.
 */
export function getTown(decay?: Decay): Kit {
  let town = towns.get(decay)
  if (!town) {
    town = buildTown(decay)
    towns.set(decay, town)
  }
  return town
}
