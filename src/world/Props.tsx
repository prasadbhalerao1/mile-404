import { Clone, useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { PowerLine } from './PowerLine.tsx'
import { HALF_SIZE, ROAD_WIDTH } from './town.ts'

type Vec3 = [number, number, number]

const model = (id: string): string => `/assets/models/${id}.glb`

interface PlacedProps {
  readonly id: string
  readonly position: Vec3
  readonly rotation?: number
  readonly scale?: number
}

/** One scanned model. Clone shares geometry and materials between repeats. */
function Placed({ id, position, rotation = 0, scale = 1 }: PlacedProps) {
  const { scene } = useGLTF(model(id))
  return <Clone object={scene} position={position} rotation-y={rotation} scale={scale} castShadow receiveShadow />
}

/** Deterministic scatter, so the desert looks the same on every visit. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

function StreetLamps() {
  const lamps: PlacedProps[] = []
  for (let z = -80; z <= 80; z += 22) {
    lamps.push({ id: 'street_lamp_01', position: [-(ROAD_WIDTH / 2 + 0.6), 0.14, z], rotation: Math.PI / 2 })
    lamps.push({ id: 'street_lamp_01', position: [ROAD_WIDTH / 2 + 0.6, 0.14, z + 11], rotation: -Math.PI / 2 })
  }
  return <>{lamps.map((lamp, i) => <Placed key={i} {...lamp} />)}</>
}

function Desert() {
  const scatter = useMemo(() => {
    const random = seeded(404)
    const items: PlacedProps[] = []
    while (items.length < 70) {
      const x = (random() * 2 - 1) * HALF_SIZE
      const z = (random() * 2 - 1) * HALF_SIZE
      // Keep the street, sidewalks and building lots clear.
      if (Math.abs(x) < 26) continue
      const roll = random()
      items.push({
        id: roll < 0.12 ? 'dead_tree_trunk' : 'wild_rooibos_bush',
        position: [x, 0, z],
        rotation: random() * Math.PI * 2,
        scale: roll < 0.12 ? 0.8 + random() * 0.6 : 0.7 + random() * 0.9,
      })
    }
    return items
  }, [])
  return <>{scatter.map((item, i) => <Placed key={i} {...item} />)}</>
}

export function Props() {
  return (
    <group>
      <StreetLamps />
      <PowerLine />
      <Desert />
      {/* Motel lot: a car under a tarp. Nobody left. */}
      <Placed id="covered_car" position={[10.5, 0, 22]} rotation={Math.PI / 2} />
      {/* Bench on the diner sidewalk; the newspaper on it is dated 17 Nov 1961. */}
      <Placed id="painted_wooden_bench" position={[-6.4, 0.14, -27]} rotation={Math.PI / 2} />
      {/* Gas station clutter */}
      <Placed id="Barrel_01" position={[19.5, 0, -43]} />
      <Placed id="Barrel_01" position={[20.3, 0, -42.2]} rotation={1.2} />
      <Placed id="wooden_crate_01" position={[19.6, 0, -33.5]} rotation={0.3} />
    </group>
  )
}

const PRELOAD = [
  'street_lamp_01', 'dead_tree_trunk', 'wild_rooibos_bush', 'covered_car',
  'painted_wooden_bench', 'Barrel_01', 'wooden_crate_01',
]
for (const id of PRELOAD) useGLTF.preload(model(id))
