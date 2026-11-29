import { describe, expect, it } from 'vitest'
import { DRIVE_SECONDS, TELEGRAM_TIMES } from '../../lore/telegram.ts'
import { END, PATH_LENGTH, distanceAt, poseAt, poseAtDistance } from './drive.ts'

describe('the drive in The Telegram', () => {
  it('is 404 metres long', () => {
    expect(Math.round(PATH_LENGTH)).toBe(404)
  })

  it('never goes backwards and ends exactly where play begins', () => {
    let last = -1
    for (let t = 0; t <= DRIVE_SECONDS + 2; t += 0.1) {
      const d = distanceAt(t)
      expect(d).toBeGreaterThanOrEqual(last)
      last = d
    }
    const end = poseAt(TELEGRAM_TIMES.done)
    expect(end.x).toBeCloseTo(END.x)
    expect(end.z).toBeCloseTo(END.z)
    expect(Math.sin(end.heading)).toBeCloseTo(Math.sin(END.heading))
    expect(end.speed).toBeCloseTo(0)
  })

  it('is continuous through the turn', () => {
    for (let d = 1; d < PATH_LENGTH; d += 1) {
      const a = poseAtDistance(d - 0.5)
      const b = poseAtDistance(d + 0.5)
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(1.01)
      expect(Math.abs(b.heading - a.heading)).toBeLessThan(0.05)
    }
  })

  it('faces the way it moves', () => {
    for (const d of [50, 320, 380]) {
      const a = poseAtDistance(d)
      const b = poseAtDistance(d + 0.5)
      const moving = Math.atan2(b.x - a.x, b.z - a.z)
      expect(Math.cos(moving - a.heading)).toBeGreaterThan(0.99)
    }
  })
})
