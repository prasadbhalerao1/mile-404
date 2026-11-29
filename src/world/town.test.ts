import { describe, expect, it } from 'vitest'
import { getTown } from './architecture/buildings.ts'
import type { ColliderSpec } from './architecture/kit.ts'
import { PROPS, furnitureColliders } from './furniture.ts'
import { BUILDINGS, CAR_START, CROSS_SIDEWALK_EXTENT, FRONTAGE, HALF_SIZE, LOOP, STOPS, buildingAt, surfaceAt } from './town.ts'

const ROAD_HALF = 4.5

/** Distance from a point to a collider's edge (negative inside). */
function clearance(c: ColliderSpec, x: number, z: number): number {
  if (c.kind === 'post') return Math.hypot(x - c.x, z - c.z) - c.radius
  const cos = Math.cos(-c.rotation)
  const sin = Math.sin(-c.rotation)
  const lx = (x - c.x) * cos - (z - c.z) * sin
  const lz = (x - c.x) * sin + (z - c.z) * cos
  const dx = Math.abs(lx) - c.halfW
  const dz = Math.abs(lz) - c.halfD
  return dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz)
}

const colliders = [...getTown().colliders, ...furnitureColliders()]

describe('Hollow Mile layout', () => {
  it('keeps every building off the streets and sidewalks', () => {
    for (const b of BUILDINGS) {
      expect(b.x0 >= FRONTAGE || b.x1 <= -FRONTAGE, b.id).toBe(true)
      const onCross = b.z0 < FRONTAGE && b.z1 > -FRONTAGE && b.x1 > -CROSS_SIDEWALK_EXTENT && b.x0 < CROSS_SIDEWALK_EXTENT
      expect(onCross, b.id).toBe(false)
    }
  })

  it('never stacks two buildings in one place', () => {
    for (const a of BUILDINGS) {
      for (const b of BUILDINGS) {
        if (a === b) continue
        const overlap = a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0
        expect(overlap, `${a.id} / ${b.id}`).toBe(false)
      }
    }
  })

  it('leaves room for the car at every stop and the start', () => {
    const spots = [...STOPS.map((s) => [s.x, s.z, s.place] as const), [CAR_START.x, CAR_START.z, 'start'] as const]
    for (const [x, z, label] of spots) {
      const tightest = Math.min(...colliders.map((c) => clearance(c, x, z)))
      expect(tightest, `${label} at ${x}, ${z}`).toBeGreaterThan(1)
    }
  })

  it('puts no loose prop inside a building', () => {
    for (const p of PROPS) expect(buildingAt(p.x, p.z), `${p.kind} at ${p.x}, ${p.z}`).toBeNull()
  })

  it('keeps the loop road inside the town and the start on the road', () => {
    expect(LOOP + ROAD_HALF).toBeLessThan(HALF_SIZE)
    for (const s of [-1, 1]) {
      expect(surfaceAt(s * LOOP, 30)).toBe('road')
      expect(surfaceAt(30, s * LOOP)).toBe('road')
    }
    expect(surfaceAt(CAR_START.x, CAR_START.z)).toBe('road')
    expect(surfaceAt(0, 0)).toBe('road')
    expect(surfaceAt(6, -40)).toBe('sidewalk')
    expect(surfaceAt(-80, 80)).toBe('dirt')
  })
})
