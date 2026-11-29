import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// The architecture kit: every wall, frame, awning and vent in town is a box or a cylinder added
// here, tinted by vertex colour, and merged into one mesh per material. A whole Main Street costs
// about a dozen draw calls, and nothing is downloaded.

export type KitMaterial =
  | 'stucco' | 'brick' | 'metal' | 'planks' | 'trim' | 'roof' | 'glass' | 'lit'
  | 'chrome' | 'fabric' | 'neon' | 'neonAlways' | 'concrete'

/** Real-world size of one texture tile, so brick courses and stucco grain match across buildings. */
const TILE = 2.5

export interface SignSpec {
  readonly lines: readonly string[]
  readonly background: string
  readonly ink: string
  readonly font: string
  readonly border?: string
  readonly position: Vector3
  readonly rotation: number
  readonly size: [number, number]
  /** Hanging crooked: rotation about the sign's own face, in radians. */
  readonly roll?: number
  /** Glows at night (neon or a lit lightbox); higher is brighter. */
  readonly glow?: number
  /** Order the sign lights in at dusk: 0 first. */
  readonly delay?: number
  /** Lit day and night (the motel's VACANCY has never switched off). */
  readonly always?: boolean
}

/** Simplified collision: circles for posts and poles, oriented boxes for solid structures. */
export type ColliderSpec =
  | { readonly kind: 'post'; readonly x: number; readonly z: number; readonly radius: number }
  | { readonly kind: 'box'; readonly x: number; readonly z: number; readonly halfW: number; readonly halfD: number; readonly rotation: number }

export interface LightSpec {
  readonly position: Vector3
  readonly color: string
  readonly intensity: number
  readonly distance: number
}

/**
 * A rule applied to every piece a kit builds: it may swap the material, change the colour, tip the
 * piece over, or drop it. Signs pass through it too. Used to build the ruined town (haunt/ruin.ts).
 */
export interface Decay {
  piece(material: KitMaterial, color: string, centre: Vector3): { material: KitMaterial; color: string; tilt?: number } | null
  sign(spec: SignSpec): SignSpec
}

export class Kit {
  readonly parts = new Map<KitMaterial, BufferGeometry[]>()
  readonly signs: SignSpec[] = []
  readonly lights: LightSpec[] = []
  readonly colliders: ColliderSpec[] = []
  private matrix = new Matrix4()
  private readonly stack: Matrix4[] = []
  private readonly color = new Color()

  private readonly decay?: Decay

  /**
   * While set, shapes are dropped but colliders, signs and lights still count: used where a
   * scanned model stands in for the kit's geometry.
   */
  muted = false

  constructor(decay?: Decay) {
    this.decay = decay
  }

  /** Build inside a local frame: origin at (x, 0, z), turned `rotation` about y. Frames nest. */
  at(x: number, z: number, rotation: number, build: () => void, y = 0): void {
    this.stack.push(this.matrix.clone())
    this.matrix = this.matrix.clone().multiply(
      new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rotation), new Vector3(1, 1, 1)),
    )
    build()
    this.matrix = this.stack.pop()!
  }

  /** A box centred at (x, y, z) in the current frame. */
  box(material: KitMaterial, x: number, y: number, z: number, w: number, h: number, d: number, color = '#ffffff', tilt = 0, roll = 0): void {
    const geometry = new BoxGeometry(w, h, d)
    worldScaleUvs(geometry, w, h, d)
    if (tilt) geometry.rotateX(tilt)
    if (roll) geometry.rotateZ(roll)
    geometry.translate(x, y, z)
    this.add(material, geometry, color)
  }

  cylinder(material: KitMaterial, x: number, y: number, z: number, radius: number, height: number, color = '#ffffff', segments = 12, top = radius): void {
    const geometry = new CylinderGeometry(top, radius, height, segments)
    geometry.translate(x, y, z)
    this.add(material, geometry, color)
  }

  /** A cylinder lying along x (for neon tubes, pipes, rails). */
  tube(material: KitMaterial, x: number, y: number, z: number, radius: number, length: number, color: string, alongZ = false, segments = 6): void {
    const geometry = new CylinderGeometry(radius, radius, length, segments)
    geometry.rotateZ(Math.PI / 2)
    if (alongZ) geometry.rotateY(Math.PI / 2)
    geometry.translate(x, y, z)
    this.add(material, geometry, color)
  }

  sign(spec: Omit<SignSpec, 'position' | 'rotation'> & { x: number; y: number; z: number; turn?: number }): void {
    const position = new Vector3(spec.x, spec.y, spec.z).applyMatrix4(this.matrix)
    const sign: SignSpec = { ...spec, position, rotation: this.heading() + (spec.turn ?? 0) }
    this.signs.push(this.decay ? this.decay.sign(sign) : sign)
  }

  light(x: number, y: number, z: number, color: string, intensity: number, distance: number): void {
    this.lights.push({ position: new Vector3(x, y, z).applyMatrix4(this.matrix), color, intensity, distance })
  }

  /** A round post the car can hit, at (x, z) in the current frame. */
  post(x: number, z: number, radius: number): void {
    const p = new Vector3(x, 0, z).applyMatrix4(this.matrix)
    this.colliders.push({ kind: 'post', x: p.x, z: p.z, radius })
  }

  /** A solid box the car can hit, centred at (x, z) in the current frame. */
  solid(x: number, z: number, w: number, d: number): void {
    const p = new Vector3(x, 0, z).applyMatrix4(this.matrix)
    this.colliders.push({ kind: 'box', x: p.x, z: p.z, halfW: w / 2, halfD: d / 2, rotation: this.heading() })
  }

  private heading(): number {
    const e = new Vector3(1, 0, 0).transformDirection(this.matrix)
    return Math.atan2(-e.z, e.x)
  }

  private add(material: KitMaterial, geometry: BufferGeometry, color: string): void {
    if (this.muted) return
    geometry.applyMatrix4(this.matrix)
    if (this.decay) {
      geometry.computeBoundingBox()
      const centre = geometry.boundingBox!.getCenter(new Vector3())
      const changed = this.decay.piece(material, color, centre)
      if (!changed) return
      material = changed.material
      color = changed.color
      if (changed.tilt) {
        // Sag about the piece's own centre, around a horizontal axis.
        geometry.translate(-centre.x, -centre.y, -centre.z)
        geometry.rotateX(changed.tilt)
        geometry.rotateZ(changed.tilt * 0.6)
        geometry.translate(centre.x, centre.y, centre.z)
      }
    }
    const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry
    this.color.set(color)
    const count = nonIndexed.getAttribute('position').count
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colors.set([this.color.r, this.color.g, this.color.b], i * 3)
    nonIndexed.setAttribute('color', new Float32BufferAttribute(colors, 3))
    const list = this.parts.get(material) ?? []
    list.push(nonIndexed)
    this.parts.set(material, list)
  }

  /** One merged geometry per material. */
  merged(): Map<KitMaterial, BufferGeometry> {
    const out = new Map<KitMaterial, BufferGeometry>()
    for (const [material, list] of this.parts) {
      const geometry = mergeGeometries(list)
      if (geometry) {
        geometry.computeBoundingSphere()
        out.set(material, geometry)
      }
    }
    return out
  }
}

/** Box UVs in metres / TILE, so a 12 m wall shows more bricks than a 3 m one. */
function worldScaleUvs(geometry: BoxGeometry, w: number, h: number, d: number): void {
  const uv = geometry.getAttribute('uv')
  // Face order: +x, -x, +y, -y, +z, -z; four vertices each.
  const faces: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
  faces.forEach(([u, v], face) => {
    for (let i = 0; i < 4; i++) {
      const index = face * 4 + i
      uv.setXY(index, (uv.getX(index) * u) / TILE, (uv.getY(index) * v) / TILE)
    }
  })
  uv.needsUpdate = true
}
