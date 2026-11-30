import { preloadModel, useModel } from './loadModel.ts'
import { Clone } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Matrix4, Mesh, Quaternion, Vector3, type InstancedMesh, type Object3D } from 'three'
import { Kit } from './architecture/kit.ts'
import { canonicalise } from './canonical.ts'
import { LAMPS, POWER_LINE_X } from './furniture.ts'
import { useOpaqueCar } from './carModel.ts'
import { PowerLine } from './PowerLine.tsx'
import { Sign } from './Town.tsx'
import { FRONTAGE, HALF_SIZE, PAYPHONE, buildingAt, roomDoorZ, surfaceAt } from './town.ts'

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
  const { scene } = useModel(model(id))
  return <Clone object={scene} position={position} rotation-y={rotation} scale={scale} castShadow receiveShadow />
}

/** Many copies of one scanned model in a single draw call per mesh. */
export function Instanced({ id, items, shadows = true }: { id: string; items: readonly PlacedProps[]; shadows?: boolean }) {
  const { scene } = useModel(model(id))
  const meshes = useMemo(() => {
    canonicalise(scene)
    const out: Mesh[] = []
    scene.updateMatrixWorld(true)
    scene.traverse((o: Object3D) => {
      if (!(o instanceof Mesh)) return
      // Instances can't carry shape keys; some scans ship unused ones, so drop them.
      if (Object.keys(o.geometry.morphAttributes).length) {
        o.geometry = o.geometry.clone()
        o.geometry.morphAttributes = {}
      }
      out.push(o)
    })
    return out
  }, [scene])
  const refs = useRef<(InstancedMesh | null)[]>([])
  useLayoutEffect(() => {
    const m = new Matrix4()
    const q = new Quaternion()
    meshes.forEach((mesh, j) => {
      const target = refs.current[j]
      if (!target) return
      items.forEach((item, i) => {
        q.setFromAxisAngle(new Vector3(0, 1, 0), item.rotation ?? 0)
        m.compose(new Vector3(...item.position), q, new Vector3().setScalar(item.scale ?? 1)).multiply(mesh.matrixWorld)
        target.setMatrixAt(i, m)
      })
      target.instanceMatrix.needsUpdate = true
      target.computeBoundingSphere()
    })
  }, [meshes, items])
  return (
    <>
      {meshes.map((mesh, j) => (
        <instancedMesh
          key={j}
          ref={(r) => {
            refs.current[j] = r
          }}
          args={[mesh.geometry, mesh.material, items.length]}
          castShadow={shadows}
          receiveShadow
        />
      ))}
    </>
  )
}

/** Deterministic scatter, so the desert looks the same on every visit. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

/** Scrub and dead trees, kept off the roads, lots and anything built. */
function useDesert(): { bushes: PlacedProps[]; trees: PlacedProps[] } {
  return useMemo(() => {
    const random = seeded(404)
    const bushes: PlacedProps[] = []
    const trees: PlacedProps[] = []
    let guard = 0
    while (bushes.length + trees.length < 110 && guard++ < 4000) {
      const x = (random() * 2 - 1) * HALF_SIZE
      const z = (random() * 2 - 1) * HALF_SIZE
      if (surfaceAt(x, z) !== 'dirt' || buildingAt(x, z, 4)) continue
      if (Math.abs(x - POWER_LINE_X) < 2 || (Math.abs(x + 66) < 16 && Math.abs(z - 30) < 18)) continue
      const tree = random() < 0.1
      const item = { id: tree ? 'dead_tree_trunk' : 'wild_rooibos_bush', position: [x, 0, z] as Vec3, rotation: random() * Math.PI * 2, scale: tree ? 0.8 + random() * 0.6 : 0.6 + random() * 1 }
      ;(tree ? trees : bushes).push(item)
    }
    return { bushes, trees }
  }, [])
}

/** Small things left exactly where they were in 1961. */
function Leftovers() {
  const geometry = useMemo(() => {
    const k = new Kit()
    // A child's tricycle in the middle of Depot Street.
    k.at(-14, 1.2, 0.7, () => {
      k.tube('trim', 0, 0.28, 0.45, 0.26, 0.05, '#2b2926', false, 14)
      for (const x of [-0.25, 0.25]) k.tube('trim', x, 0.16, -0.25, 0.15, 0.04, '#2b2926', false, 12)
      k.box('trim', 0, 0.36, 0.1, 0.06, 0.06, 0.7, '#c8382f')
      k.box('trim', 0, 0.48, -0.12, 0.26, 0.05, 0.2, '#e8e3d8')
      k.box('trim', 0, 0.62, 0.42, 0.5, 0.04, 0.04, '#c8382f')
    })
    // A pair of shoes outside Room 404, side by side, laces still tied.
    const doorX = FRONTAGE + 7.5
    for (const dz of [-0.12, 0.12]) k.box('trim', doorX + 0.5, 0.25, roomDoorZ(3) + 0.5 + dz, 0.28, 0.09, 0.11, '#3a2a20')
    // A phone booth by the gas station, its receiver hanging off the hook.
    k.at(PAYPHONE.x, PAYPHONE.z, -Math.PI / 2, () => {
      k.box('trim', 0, 1.15, 0, 0.9, 2.3, 0.9, '#c8c3b4')
      k.box('lit', 0, 1.4, 0.46, 0.7, 1.4, 0.02)
      k.box('trim', 0, 2.38, 0, 1, 0.16, 1, '#2f4f6a')
      k.box('trim', 0.1, 0.9, 0.3, 0.06, 0.3, 0.06, '#1b1b1b')
    })
    // The mailbox at the end of the Bells' drive.
    k.at(-FRONTAGE - 0.5, 46, 0, () => {
      k.box('trim', 0, 0.6, 0, 0.1, 1.2, 0.1, '#5a4632')
      k.box('trim', 0, 1.25, 0, 0.4, 0.3, 0.55, '#d9d4c4')
    })
    return k.merged()
  }, [])
  return (
    <group>
      {[...geometry].map(([key, g]) => (
        <mesh key={key} geometry={g} castShadow receiveShadow>
          {key === 'lit' ? (
            <meshStandardMaterial color="#3d3326" emissive="#ffc27a" emissiveIntensity={0.6} />
          ) : (
            <meshStandardMaterial vertexColors roughness={0.6} />
          )}
        </mesh>
      ))}
      <Sign lines={['J. BELL']} style={{ background: '#d9d4c4', ink: '#2b2926', font: '"Overpass Variable", sans-serif' }} position={[-FRONTAGE - 0.24, 1.25, 46]} rotation={Math.PI / 2} size={[0.5, 0.2]} />
      {/* The newspaper left on the diner bench: the day the interstate opened. */}
      <Sign
        lines={['HOLLOW MILE COURIER', 'NOV 17 1961 · INTERSTATE OPENS']}
        style={{ background: '#e9e2cf', ink: '#2b2926', font: '"Courier Prime", monospace' }}
        position={[-FRONTAGE + 0.9, 0.62, -27]}
        rotation={Math.PI / 2}
        size={[0.7, 0.25]}
      />
    </group>
  )
}

export function Props() {
  const { bushes, trees } = useDesert()
  const lamps = useMemo(() => LAMPS.map((l) => ({ id: 'street_lamp_01', position: [l.x, 0.14, l.z] as Vec3, rotation: l.rotation })), [])
  return (
    <group>
      <Instanced id="street_lamp_01" items={lamps} />
      <PowerLine x={POWER_LINE_X} />
      <Instanced id="wild_rooibos_bush" items={bushes} shadows={false} />
      <Instanced id="dead_tree_trunk" items={trees} />
      <Leftovers />
      {/* The motel lot: a car under a tarp. Nobody came back for it. */}
      <Placed id="covered_car" position={[11, 0, 36]} rotation={Math.PI / 2} />
      {/* In the diner lot, a Cadillac like yours with its headlights still on. */}
      <ParkedTwin />
      <Placed id="painted_wooden_bench" position={[-FRONTAGE + 0.7, 0.14, -27]} rotation={Math.PI / 2} />
    </group>
  )
}

function ParkedTwin() {
  const scene = useOpaqueCar()
  return (
    <group position={[-11.4, 0, -10.6]} rotation-y={Math.PI / 2 + 0.08}>
      <Clone object={scene} position={[0.09, 0, 0.24]} castShadow receiveShadow />
      {[-0.66, 0.66].map((x) => (
        <mesh key={x} position={[x, 0.86, 2.78]}>
          <circleGeometry args={[0.13, 16]} />
          <meshBasicMaterial color="#fff1c8" toneMapped={false} />
        </mesh>
      ))}
      <spotLight position={[0, 0.9, 2.6]} angle={0.55} penumbra={0.7} distance={18} intensity={30} color="#ffe4b0" />
    </group>
  )
}

const PRELOAD = ['street_lamp_01', 'dead_tree_trunk', 'wild_rooibos_bush', 'covered_car', 'painted_wooden_bench', 'Barrel_01', 'wooden_crate_01']
for (const id of PRELOAD) preloadModel(model(id))
