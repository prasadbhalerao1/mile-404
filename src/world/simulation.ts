import type RAPIER from '@dimforge/rapier3d-compat'
import { getTown } from './architecture/buildings.ts'
import { PROPS, furnitureColliders, type PropKind } from './furniture.ts'
import type { Physics, PropShape } from './physics.ts'

/** Mass and material per prop: a cone flies, a full barrel barely moves for a Cadillac. */
export const PROP_SHAPES: Record<PropKind, PropShape> = {
  cone: { shape: 'cone', half: { x: 0.24, y: 0.38, z: 0.24 }, mass: 3, friction: 0.6, restitution: 0.35, sound: 'plastic' },
  can: { shape: 'cylinder', half: { x: 0.3, y: 0.48, z: 0.3 }, mass: 14, friction: 0.5, restitution: 0.3, sound: 'metal' },
  mailbox: { shape: 'box', half: { x: 0.2, y: 0.65, z: 0.28 }, mass: 18, friction: 0.7, restitution: 0.2, sound: 'metal' },
  fence: { shape: 'box', half: { x: 1, y: 0.5, z: 0.05 }, mass: 10, friction: 0.8, restitution: 0.1, sound: 'wood' },
  crate: { shape: 'box', half: { x: 0.42, y: 0.42, z: 0.42 }, mass: 30, friction: 0.8, restitution: 0.1, sound: 'wood' },
  barrel: { shape: 'cylinder', half: { x: 0.32, y: 0.45, z: 0.32 }, mass: 110, friction: 0.6, restitution: 0.15, sound: 'clang' },
}

export interface Simulation {
  readonly physics: Physics
  readonly props: ReadonlyMap<PropKind, RAPIER.RigidBody[]>
}

let ready: Promise<Simulation> | null = null

/** Build the physics world once per visit: architecture, furniture and props. */
export function loadSimulation(): Promise<Simulation> {
  // Rapier (with its WASM inlined) is its own chunk: it downloads alongside the town's assets
  // instead of holding up the first frame.
  ready ??= import('./physics.ts').then(async ({ Physics, initPhysics }) => {
    await initPhysics()
    const physics = new Physics()
    for (const collider of getTown().colliders) physics.addStatic(collider, collider.kind === 'post' ? 3 : 6)
    for (const collider of furnitureColliders()) physics.addStatic(collider, 4)
    const props = new Map<PropKind, RAPIER.RigidBody[]>()
    for (const p of PROPS) {
      const list = props.get(p.kind) ?? []
      list.push(physics.addProp(PROP_SHAPES[p.kind], p.x, p.z, p.rotation))
      props.set(p.kind, list)
    }
    return { physics, props }
  })
  return ready
}
