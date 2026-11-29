import { useMemo } from 'react'
import { Kit } from '../architecture/kit.ts'
import { BUILDINGS } from '../town.ts'

// Rubble heaped against every building in the ruined town: fallen brick, plaster and timber,
// one merged mesh. Placed hard against the walls, where the car never needs to go.

function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

// Pale plaster, broken brick and old timber: light enough to read against the dark ground.
const COLOURS = ['#8a8073', '#6f675c', '#7a4a36', '#5e5348', '#9a9184']

export function Rubble() {
  const geometry = useMemo(() => {
    const k = new Kit()
    const random = seeded(404)
    for (const b of BUILDINGS) {
      const perimeter = 2 * (b.x1 - b.x0 + b.z1 - b.z0)
      const heaps = Math.round(perimeter / 6)
      for (let h = 0; h < heaps; h++) {
        // A point along the building's edge, just outside the wall.
        let along = random() * perimeter
        let x: number
        let z: number
        const w = b.x1 - b.x0
        const d = b.z1 - b.z0
        if (along < w) [x, z] = [b.x0 + along, b.z0 - 0.7]
        else if ((along -= w) < d) [x, z] = [b.x1 + 0.7, b.z0 + along]
        else if ((along -= d) < w) [x, z] = [b.x1 - along, b.z1 + 0.7]
        else [x, z] = [b.x0 - 0.7, b.z1 - (along - w)]
        // Each heap: a few chunks of different sizes, tumbled.
        const chunks = 3 + Math.floor(random() * 4)
        for (let c = 0; c < chunks; c++) {
          const size = 0.25 + random() * 0.8
          k.at(x + (random() - 0.5) * 1.4, z + (random() - 0.5) * 1.4, random() * Math.PI, () => {
            k.box('trim', 0, size * 0.35, 0, size, size * 0.6, size * (0.5 + random()), COLOURS[Math.floor(random() * COLOURS.length)]!, (random() - 0.5) * 0.8, (random() - 0.5) * 0.8)
          })
        }
        // Now and then a fallen beam leaning out from the wall.
        if (random() < 0.3) {
          k.at(x, z, random() * Math.PI, () => k.box('trim', 0, 0.4, 0, 0.18, 0.18, 2.6 + random() * 1.5, '#3b2c1e', 0.32, 0))
        }
      }
    }
    return k.merged().get('trim')!
  }, [])

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} />
    </mesh>
  )
}
