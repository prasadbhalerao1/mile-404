// Arcade car physics: deliberately simple, tuned for feel rather than realism.
// Pure functions so the handling can be unit tested without a renderer.

export interface CarState {
  readonly x: number
  readonly z: number
  /** Radians. 0 faces +z. */
  readonly heading: number
  /** Metres per second, negative when reversing. */
  readonly speed: number
}

export interface CarInput {
  /** -1 brake/reverse … 1 accelerate */
  readonly throttle: number
  /** -1 left … 1 right */
  readonly steer: number
}

export const HANDLING = {
  acceleration: 9,
  braking: 22,
  maxSpeed: 16,
  maxReverse: 5,
  rollingDrag: 2.4,
  maxYawRate: 1.9,
} as const

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value))

export function stepCar(car: CarState, input: CarInput, dt: number): CarState {
  const { acceleration, braking, maxSpeed, maxReverse, rollingDrag, maxYawRate } = HANDLING
  let speed = car.speed

  if (input.throttle > 0) {
    speed += input.throttle * (speed < 0 ? braking : acceleration) * dt
  } else if (input.throttle < 0) {
    speed += input.throttle * (speed > 0 ? braking : acceleration * 0.6) * dt
  } else {
    const drag = rollingDrag * dt
    speed = Math.abs(speed) <= drag ? 0 : speed - Math.sign(speed) * drag
  }
  speed = clamp(speed, -maxReverse, maxSpeed)

  // Steering only bites when the wheels roll, and flips in reverse like a real car.
  const grip = Math.abs(speed) / (Math.abs(speed) + 3)
  const heading = car.heading - input.steer * maxYawRate * grip * Math.sign(speed) * dt

  return {
    speed,
    heading,
    x: car.x + Math.sin(heading) * speed * dt,
    z: car.z + Math.cos(heading) * speed * dt,
  }
}

/** The town you can't leave: crossing an edge brings you back in from the opposite side. */
export function wrapIntoTown(car: CarState, halfSize: number): { car: CarState; wrapped: boolean } {
  const size = halfSize * 2
  const wrap = (value: number): number =>
    value > halfSize ? value - size : value < -halfSize ? value + size : value
  const x = wrap(car.x)
  const z = wrap(car.z)
  return { car: { ...car, x, z }, wrapped: x !== car.x || z !== car.z }
}
