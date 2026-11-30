import { describe, expect, it } from 'vitest'
import { ADAPT, Adaptive, guessTier } from './quality.ts'

/** Runs the controller at a steady frame rate for some seconds; returns every tier change. */
function run(adaptive: Adaptive, fps: number, seconds: number, visible = true): string[] {
  const changes: string[] = []
  for (let t = 0; t < seconds * fps; t++) {
    const tier = adaptive.frame(1 / fps, visible)
    if (tier) changes.push(tier)
  }
  return changes
}

describe('guessTier', () => {
  it('starts phones on medium and tiny devices on low, without reading the user agent', () => {
    expect(guessTier({ coarse: true, cores: 8, memory: 8, pixels: 1170 * 2532 })).toBe('medium')
    expect(guessTier({ coarse: true, cores: 2, pixels: 720 * 1280 })).toBe('low')
    expect(guessTier({ coarse: false, cores: 12, memory: 16, pixels: 1920 * 1080 })).toBe('high')
    // An ordinary laptop, or a browser that won't say: start on medium and climb.
    expect(guessTier({ coarse: false, cores: 6, memory: 8, pixels: 1920 * 1080 })).toBe('medium')
    expect(guessTier({ coarse: false, pixels: 1920 * 1080 })).toBe('medium')
  })
})

describe('Adaptive', () => {
  it('ignores a brief dip', () => {
    const a = new Adaptive('high')
    run(a, 60, 10)
    expect(run(a, 25, 1)).toEqual([])
    expect(a.tier).toBe('high')
  })

  it('steps down one tier at a time after sustained poor frames, waiting between steps', () => {
    const a = new Adaptive('high')
    const changes = run(a, 25, ADAPT.settle + ADAPT.window + 1)
    expect(changes).toEqual(['medium'])
    expect(run(a, 25, ADAPT.settle + ADAPT.window + 1)).toEqual(['low'])
    expect(run(a, 10, 30)).toEqual([])
  })

  it('recovers only after a long steady stretch', () => {
    const a = new Adaptive('high')
    run(a, 25, ADAPT.settle + ADAPT.window + 1)
    expect(a.tier).toBe('medium')
    expect(run(a, 60, ADAPT.recover / 2)).toEqual([])
    expect(run(a, 60, ADAPT.recover * 2)).toEqual(['high'])
  })

  it('stays down for the visit if climbing back up fails', () => {
    const a = new Adaptive('high')
    run(a, 25, ADAPT.settle + ADAPT.window + 1)
    run(a, 60, ADAPT.recover * 2)
    expect(a.tier).toBe('high')
    // The climb fails within seconds.
    expect(run(a, 25, 3)).toEqual(['medium'])
    expect(run(a, 60, 120)).toEqual([])
  })

  it('does not count a hidden tab or long hitches', () => {
    const a = new Adaptive('high')
    expect(run(a, 20, 30, false)).toEqual([])
    for (let i = 0; i < 100; i++) expect(a.frame(1, true)).toBeNull()
    expect(a.tier).toBe('high')
  })
})
