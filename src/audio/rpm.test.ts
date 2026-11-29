import { describe, expect, it } from 'vitest'
import { engineMix, engineState } from './rpm.ts'

describe('engine model', () => {
  it('idles when stopped and climbs with speed', () => {
    expect(engineState(0, 0).rpm).toBeCloseTo(0.14)
    expect(engineState(3, 1).rpm).toBeGreaterThan(engineState(1, 1).rpm)
  })

  it('drops the revs at each upshift', () => {
    const before = engineState(4.1, 1)
    const after = engineState(4.4, 1)
    expect(after.gear).toBe(before.gear + 1)
    expect(after.rpm).toBeLessThan(before.rpm)
  })

  it('stays within range at any speed or input', () => {
    for (const speed of [-5, 0, 7, 16, 40]) {
      for (const throttle of [-1, 0, 1]) {
        const { rpm, load } = engineState(speed, throttle)
        expect(rpm).toBeGreaterThanOrEqual(0.14)
        expect(rpm).toBeLessThanOrEqual(1)
        expect(load).toBeGreaterThan(0)
      }
    }
  })

  it('crossfades at constant power', () => {
    for (const rpm of [0, 0.25, 0.33, 0.4, 1]) {
      const { idle, motor } = engineMix(rpm)
      expect(idle ** 2 + motor ** 2).toBeCloseTo(1)
    }
  })
})
