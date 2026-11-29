import { describe, expect, it } from 'vitest'
import { HANDLING, stepCar, wrapIntoTown, type CarState } from './car.ts'

const parked: CarState = { x: 0, z: 0, heading: 0, speed: 0 }

function drive(car: CarState, throttle: number, steer: number, seconds: number): CarState {
  let state = car
  for (let t = 0; t < seconds; t += 1 / 60) state = stepCar(state, { throttle, steer }, 1 / 60)
  return state
}

describe('car handling', () => {
  it('accelerates forward along its heading', () => {
    const car = drive(parked, 1, 0, 1)
    expect(car.speed).toBeGreaterThan(0)
    expect(car.z).toBeGreaterThan(0)
    expect(car.x).toBeCloseTo(0)
  })

  it('never exceeds top speed or reverse speed', () => {
    expect(drive(parked, 1, 0, 20).speed).toBeCloseTo(HANDLING.maxSpeed)
    expect(drive(parked, -1, 0, 20).speed).toBeCloseTo(-HANDLING.maxReverse)
  })

  it('coasts to a full stop', () => {
    expect(drive(drive(parked, 1, 0, 2), 0, 0, 10).speed).toBe(0)
  })

  it('cannot turn while standing still', () => {
    expect(drive(parked, 0, 1, 2).heading).toBe(0)
  })

  it('steers the opposite way in reverse', () => {
    const forward = drive({ ...parked, speed: 5 }, 0.3, 1, 0.5)
    const backward = drive({ ...parked, speed: -4 }, -0.3, 1, 0.5)
    expect(Math.sign(forward.heading)).toBe(-Math.sign(backward.heading))
  })
})

describe('the town you cannot leave', () => {
  it('wraps you back in from the opposite edge', () => {
    const { car, wrapped } = wrapIntoTown({ ...parked, x: 91, z: -95 }, 90)
    expect(wrapped).toBe(true)
    expect(car.x).toBeCloseTo(-89)
    expect(car.z).toBeCloseTo(85)
  })

  it('leaves you alone inside town', () => {
    expect(wrapIntoTown({ ...parked, x: 10, z: 10 }, 90).wrapped).toBe(false)
  })
})
