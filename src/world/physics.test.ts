import { beforeAll, describe, expect, it } from 'vitest'
import { CAR_HALF, Physics, STEP, initPhysics } from './physics.ts'
import { PROP_SHAPES } from './simulation.ts'

beforeAll(async () => {
  await initPhysics()
})

/** Drive north at a fixed arcade speed for `seconds`, the way the car component does. */
function drive(physics: Physics, speed: number, seconds: number): void {
  for (let t = 0; t < seconds; t += STEP) {
    physics.car.setLinvel({ x: 0, y: 0, z: speed }, true)
    physics.step(t * 1000)
  }
}

describe('physics world', () => {
  it('stops the car at a wall instead of passing through it', () => {
    const physics = new Physics()
    physics.addStatic({ kind: 'box', x: 0, z: 10, halfW: 5, halfD: 0.5, rotation: 0 })
    physics.place(0, 0, 0)
    drive(physics, 16, 2)
    const z = physics.car.translation().z
    expect(z).toBeLessThan(10 - 0.5 - CAR_HALF.z + 0.05)
    expect(z).toBeGreaterThan(5)
    expect(physics.car.translation().y).toBeCloseTo(CAR_HALF.y + 0.15)
  })

  it('knocks a cone out of the way and barely shifts a full barrel', () => {
    const physics = new Physics()
    const cone = physics.addProp(PROP_SHAPES.cone, 0, 8, 0)
    const barrel = physics.addProp(PROP_SHAPES.barrel, 30, 8, 0)
    expect(cone.isSleeping()).toBe(true)
    physics.place(0, 0, 0)
    drive(physics, 12, 1.5)
    const c = cone.translation()
    expect(Math.hypot(c.x, c.z - 8)).toBeGreaterThan(2)
    // The barrel was never touched: still asleep, still where it stood.
    expect(barrel.translation().x).toBeCloseTo(30, 1)
  })
})
