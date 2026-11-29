import { useMemo } from 'react'
import { Instanced } from '../Props.tsx'
import { BUILDINGS } from '../town.ts'

// Rubble heaped against every building in the ruined town: a scanned pile of fallen roof tiles
// (Sketchfab, CC BY), repeated at different sizes and turns. Placed hard against the walls,
// where the car never needs to go. One draw call per mesh, however many heaps.

function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export function Rubble() {
  const heaps = useMemo(() => {
    const random = seeded(404)
    const out: { id: string; position: [number, number, number]; rotation: number; scale: number }[] = []
    for (const b of BUILDINGS) {
      const perimeter = 2 * (b.x1 - b.x0 + b.z1 - b.z0)
      const count = Math.max(1, Math.round(perimeter / 14))
      for (let h = 0; h < count; h++) {
        // A point along the building's edge, just outside the wall.
        let along = random() * perimeter
        const w = b.x1 - b.x0
        const d = b.z1 - b.z0
        let x: number
        let z: number
        if (along < w) [x, z] = [b.x0 + along, b.z0 - 1]
        else if ((along -= w) < d) [x, z] = [b.x1 + 1, b.z0 + along]
        else if ((along -= d) < w) [x, z] = [b.x1 - along, b.z1 + 1]
        else [x, z] = [b.x0 - 1, b.z1 - (along - w)]
        out.push({ id: 'rubble_tiles', position: [x, 0, z], rotation: random() * Math.PI * 2, scale: 0.35 + random() * 0.35 })
      }
    }
    return out
  }, [])

  return <Instanced id="rubble_tiles" items={heaps} />
}
