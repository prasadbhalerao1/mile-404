import { describe, expect, it } from 'vitest'
import { BAND, FRAGMENTS, frequencyFor } from './transmission.ts'

describe('frequencyFor', () => {
  it('gives every broken road the same frequency every time, on the dial, never WHM 40.4', () => {
    const roads = ['/blog/my-cat', '/a/b/c', '/wp-admin', '/404', '/%F0%9F%91%BB', '/x'.repeat(300)]
    for (const road of roads) {
      const f = frequencyFor(road)
      expect(frequencyFor(road)).toBe(f)
      expect(f).toBeGreaterThanOrEqual(BAND.min)
      expect(f).toBeLessThanOrEqual(BAND.max)
      expect(f).not.toBe(40.4)
      expect(Math.round(f * 10) / 10).toBe(f)
    }
  })

  it('spreads roads across the band', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, i) => frequencyFor(`/road-${i}`)))
    expect(seen.size).toBeGreaterThan(20)
  })

  it('has five fragments of the last transmission', () => {
    expect(FRAGMENTS).toHaveLength(5)
  })
})
