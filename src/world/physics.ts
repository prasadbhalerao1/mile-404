import RAPIER from '@dimforge/rapier3d-compat'
import type { ColliderSpec } from './architecture/kit.ts'

// Rapier, kept out of React entirely: one world, stepped at a fixed 60 Hz from the car's frame
// loop. The arcade controller stays in charge of driving; Rapier only answers "what did we hit".

import { STEP } from './step.ts'

export { STEP }

// Collision layers: membership in the high 16 bits, what it collides with in the low 16.
const GROUND = 1
const STATIC = 2
const CAR = 4
const PROP = 8
const groups = (member: number, filter: number): number => (member << 16) | filter

/** Car body: about the Cadillac's footprint, separate from its detailed visual model. */
export const CAR_HALF = { x: 0.95, y: 0.6, z: 2.75 } as const
const CAR_MASS = 1600

export type PropSound = 'plastic' | 'metal' | 'wood' | 'clang'

export interface PropShape {
  readonly shape: 'box' | 'cylinder' | 'cone'
  /** Half extents for a box; [radius, halfHeight] in x and y for a cylinder or cone. */
  readonly half: { readonly x: number; readonly y: number; readonly z: number }
  readonly mass: number
  readonly friction: number
  readonly restitution: number
  readonly sound: PropSound
}

export interface Impact {
  readonly sound: PropSound
  /** 0 to 1, how hard. */
  readonly strength: number
  /** The prop's mass, when the car was what hit it: heavier things take more speed off the car. */
  readonly carHitMass: number
}

export class Physics {
  readonly world: RAPIER.World
  readonly car: RAPIER.RigidBody
  private readonly carCollider: RAPIER.Collider
  private readonly queue = new RAPIER.EventQueue(true)
  private readonly sounds = new Map<number, { sound: PropSound; mass: number; last: number }>()

  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 })
    this.world.timestep = STEP
    // The ground: only props rest on it; the car's height is locked.
    this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(400, 0.5, 400).setTranslation(0, -0.5, 0).setCollisionGroups(groups(GROUND, PROP)).setFriction(0.9),
    )
    const body = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(0, CAR_HALF.y + 0.15, 0)
      .enabledTranslations(true, false, true)
      .enabledRotations(false, true, false)
      .setCcdEnabled(true)
      .setCanSleep(false)
    this.car = this.world.createRigidBody(body)
    const volume = 8 * CAR_HALF.x * CAR_HALF.y * CAR_HALF.z
    this.carCollider = this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(CAR_HALF.x, CAR_HALF.y, CAR_HALF.z)
        .setDensity(CAR_MASS / volume)
        .setFriction(0.2)
        .setRestitution(0.15)
        .setCollisionGroups(groups(CAR, STATIC | PROP)),
      this.car,
    )
  }

  /** Walls, posts and poles: fixed colliders generated from the architecture, not its meshes. */
  addStatic(spec: ColliderSpec, height = 4): void {
    const desc =
      spec.kind === 'post'
        ? RAPIER.ColliderDesc.cylinder(height / 2, spec.radius).setTranslation(spec.x, height / 2, spec.z)
        : RAPIER.ColliderDesc.cuboid(spec.halfW, height / 2, spec.halfD)
            .setTranslation(spec.x, height / 2, spec.z)
            .setRotation({ x: 0, y: Math.sin(spec.rotation / 2), z: 0, w: Math.cos(spec.rotation / 2) })
    this.world.createCollider(desc.setRestitution(0.25).setFriction(0.4).setCollisionGroups(groups(STATIC, CAR | PROP)))
  }

  /** A knockable prop. It starts asleep, so it costs nothing until something touches it. */
  addProp(kind: PropShape, x: number, z: number, rotation: number): RAPIER.RigidBody {
    const body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, kind.half.y, z)
        .setRotation({ x: 0, y: Math.sin(rotation / 2), z: 0, w: Math.cos(rotation / 2) })
        .setLinearDamping(0.35)
        .setAngularDamping(0.5)
        .setCcdEnabled(kind.mass < 10),
    )
    const shape =
      kind.shape === 'box'
        ? RAPIER.ColliderDesc.cuboid(kind.half.x, kind.half.y, kind.half.z)
        : kind.shape === 'cylinder'
          ? RAPIER.ColliderDesc.cylinder(kind.half.y, kind.half.x)
          : RAPIER.ColliderDesc.cone(kind.half.y, kind.half.x)
    const collider = this.world.createCollider(
      shape
        .setMass(kind.mass)
        .setFriction(kind.friction)
        .setRestitution(kind.restitution)
        .setCollisionGroups(groups(PROP, GROUND | STATIC | CAR | PROP))
        .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS)
        .setContactForceEventThreshold(kind.mass * 40),
      body,
    )
    this.sounds.set(collider.handle, { sound: kind.sound, mass: kind.mass, last: 0 })
    body.sleep()
    return body
  }

  /** One fixed step. Returns the props that were struck hard enough to be heard. */
  step(now: number): Impact[] {
    this.world.step(this.queue)
    const impacts: Impact[] = []
    const carHandle = this.carCollider.handle
    this.queue.drainContactForceEvents((event) => {
      const [a, b] = [event.collider1(), event.collider2()]
      const handle = this.sounds.has(a) ? a : b
      const prop = this.sounds.get(handle)
      if (!prop || now - prop.last < 350) return
      prop.last = now
      const byCar = a === carHandle || b === carHandle
      if (byCar) this.shove(handle, prop.mass)
      impacts.push({ sound: prop.sound, strength: Math.min(1, event.totalForceMagnitude() / (prop.mass * 600)), carHitMass: byCar ? prop.mass : 0 })
    })
    return impacts
  }

  /**
   * The arcade car sets its own velocity every step, which would plough props along its bumper.
   * Instead a struck prop is knocked out of the way: forward with the car, out to the side it was
   * hit on, and up a little, scaled by how fast the car was going. Heavy things move less.
   */
  private shove(handle: number, mass: number): void {
    const body = this.world.getCollider(handle)?.parent()
    if (!body) return
    const v = this.car.linvel()
    const speed = Math.hypot(v.x, v.z)
    if (speed < 0.5) return
    const c = this.car.translation()
    const p = body.translation()
    const [fx, fz] = [v.x / speed, v.z / speed]
    // Which side of the car's path the prop is on.
    const side = Math.sign((p.x - c.x) * fz - (p.z - c.z) * fx) || 1
    const give = mass < 40 ? 0.7 : 0.45
    const k = mass * speed * give
    body.applyImpulse({ x: k * (fx * 0.7 + fz * side * 0.6), y: k * 0.28, z: k * (fz * 0.7 - fx * side * 0.6) }, true)
    body.applyTorqueImpulse({ x: k * 0.05 * side, y: k * 0.03, z: -k * 0.05 }, true)
  }

  /** Put the car somewhere, at rest. */
  place(x: number, z: number, heading: number): void {
    this.car.setTranslation({ x, y: CAR_HALF.y + 0.15, z }, true)
    this.car.setRotation({ x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) }, true)
    this.car.setLinvel({ x: 0, y: 0, z: 0 }, true)
    this.car.setAngvel({ x: 0, y: 0, z: 0 }, true)
  }
}

/** Load Rapier's WASM (embedded in the module, so no extra request). */
export const initPhysics = (): Promise<void> => RAPIER.init()
