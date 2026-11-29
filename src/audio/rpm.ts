// A 1953 Hydramatic in miniature: four gears, shifting up as the Cadillac gathers speed, so the
// engine note climbs, drops at each shift and climbs again instead of rising forever.

/** Upshift speeds in metres per second; the car tops out at 16. */
const SHIFTS = [0, 4.2, 8.4, 12.4, 17] as const
const IDLE = 0.14

export interface EngineState {
  /** 0 at idle, 1 at the red line. */
  readonly rpm: number
  readonly gear: number
  /** 0 coasting, 1 pulling hard. */
  readonly load: number
}

export function engineState(speed: number, throttle: number): EngineState {
  const v = Math.abs(speed)
  let gear = 1
  while (gear < SHIFTS.length - 1 && v > SHIFTS[gear]!) gear++
  const low = SHIFTS[gear - 1]!
  const high = SHIFTS[gear]!
  const within = Math.min(1, (v - low) / (high - low))
  // Each gear starts a little higher than idle and pulls up towards the red line.
  const base = v < 0.3 ? IDLE : 0.32 + within * 0.6 - (gear - 1) * 0.03
  const pulling = throttle > 0 ? throttle : 0
  const rpm = Math.min(1, Math.max(IDLE, base + pulling * 0.08))
  return { rpm, gear, load: throttle > 0 ? 0.4 + pulling * 0.6 : throttle < 0 ? 0.15 : 0.25 }
}

/** Equal-power crossfade weights between the idle and the under-way recordings. */
export function engineMix(rpm: number): { idle: number; motor: number } {
  const t = Math.min(1, Math.max(0, (rpm - 0.18) / 0.3))
  return { idle: Math.cos((t * Math.PI) / 2), motor: Math.sin((t * Math.PI) / 2) }
}
