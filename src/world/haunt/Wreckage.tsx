import { useModel } from '../loadModel.ts'
import { Clone } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Box3, Frustum, Matrix4, Sphere, Vector3, type Group } from 'three'
import { flatten } from '../flatten.ts'
import { Instanced } from '../Props.tsx'
import { carTelemetry } from '../telemetry.ts'
import { BUILDINGS, FRONTAGE, HOUSES, PAYPHONE, WATER_TOWER, roomDoorZ } from '../town.ts'

// What the earlier guests left behind, in scanned models (Poly Haven, CC0): tyres and rims against
// the walls, a trail of suitcases up Main Street, barriers at the crossroads, and two things that
// move, but only while nobody is looking: a wheelchair that turns to the car, a rocking chair.

type Vec3 = [number, number, number]
const model = (id: string): string => `/assets/models/${id}.glb`

function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** Tyres and rims dumped against the buildings, a few per block. */
function debris(): { tyres: { id: string; position: Vec3; rotation: number }[]; rims: { id: string; position: Vec3; rotation: number }[] } {
  const random = seeded(1961)
  const tyres: { id: string; position: Vec3; rotation: number }[] = []
  const rims: { id: string; position: Vec3; rotation: number }[] = []
  for (const b of BUILDINGS) {
    const count = 1 + Math.floor(random() * 2)
    for (let i = 0; i < count; i++) {
      const side = random() < 0.5
      const x = side ? b.x0 - 0.9 : b.x1 + 0.9
      const z = b.z0 + random() * (b.z1 - b.z0)
      ;(random() < 0.6 ? tyres : rims).push({ id: '', position: [x, 0, z], rotation: random() * Math.PI * 2 })
    }
  }
  return { tyres: tyres.map((t) => ({ ...t, id: 'old_tyre' })), rims: rims.map((r) => ({ ...r, id: 'rusted_wheel_rim_01' })) }
}

// Suitcases on the east sidewalk, from the edge of town toward the motel, as if dropped running.
const SUITCASES = Array.from({ length: 7 }, (_, i) => ({
  id: 'vintage_suitcase',
  position: [FRONTAGE - 1.4 + (i % 2) * 0.8, 0, -62 + i * 9.5] as Vec3,
  rotation: i * 1.7,
}))

const BARRIERS = [
  { id: 'concrete_road_barrier', position: [-7.2, 0, -6.8] as Vec3, rotation: Math.PI / 4 },
  { id: 'concrete_road_barrier', position: [7.2, 0, 6.8] as Vec3, rotation: Math.PI / 4 },
  { id: 'concrete_road_barrier', position: [7.4, 0, -7] as Vec3, rotation: -Math.PI / 4 },
]

/** A scan of any scale, stood on the ground with its longest side `size` metres. */
export function Scan({ id, size, position, rotation = 0 }: { id: string; size: number; position: Vec3; rotation?: number }) {
  const scene = flatten(useModel(model(id)).scene)
  const fit = useMemo(() => {
    const box = new Box3().setFromObject(scene)
    const dims = box.getSize(new Vector3())
    const centre = box.getCenter(new Vector3())
    return { scale: size / Math.max(dims.x, dims.z), offset: [-centre.x, -box.min.y, -centre.z] as Vec3 }
  }, [scene, size])
  return (
    <group position={position} rotation-y={rotation} scale={fit.scale}>
      <Clone object={scene} position={fit.offset} castShadow receiveShadow />
    </group>
  )
}

// Hudson Hornets left where they stopped: on the sidewalks, one nose-first into the bank.
const WRECKS: { position: Vec3; rotation: number }[] = [
  { position: [FRONTAGE - 1.6, 0, -52], rotation: 0.25 },
  { position: [-FRONTAGE + 1.4, 0, -31], rotation: Math.PI / 2 + 0.4 },
  { position: [FRONTAGE - 1.2, 0, 6], rotation: Math.PI + 0.2 },
  { position: [-FRONTAGE + 1.8, 0, 46], rotation: -0.5 },
]

const SCRATCH = { frustum: new Frustum(), m: new Matrix4(), sphere: new Sphere(new Vector3(), 1.2) }

/** Only moves while the camera cannot see it. */
function Unseen({ id, position, children }: { id: string; position: Vec3; children: (group: Group, t: number) => void }) {
  const scene = flatten(useModel(model(id)).scene)
  const group = useRef<Group>(null)
  useFrame(({ camera, clock }) => {
    const node = group.current
    if (!node) return
    SCRATCH.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    SCRATCH.frustum.setFromProjectionMatrix(SCRATCH.m)
    SCRATCH.sphere.center.set(position[0], 0.6, position[2])
    if (!SCRATCH.frustum.intersectsSphere(SCRATCH.sphere)) children(node, clock.elapsedTime)
  })
  return (
    <group ref={group} position={position}>
      <Clone object={scene} castShadow receiveShadow />
    </group>
  )
}

export function Wreckage() {
  const { tyres, rims } = useMemo(() => debris(), [])
  const chair: Vec3 = [FRONTAGE + 8.6, 0, roomDoorZ(4) + 1.4]
  const wheelchair: Vec3 = [-FRONTAGE + 1.2, 0, -27]
  return (
    <group>
      <Instanced id="old_tyre" items={tyres} />
      <Instanced id="rusted_wheel_rim_01" items={rims} />
      <Instanced id="vintage_suitcase" items={SUITCASES} />
      <Instanced id="concrete_road_barrier" items={BARRIERS} />
      <Instanced id="old_gas_mask" items={[{ id: 'old_gas_mask', position: [PAYPHONE.x + 0.5, 0, PAYPHONE.z + 0.7], rotation: 2.2 }]} shadows={false} />
      <Instanced id="rubber_duck_toy" items={[{ id: 'rubber_duck_toy', position: [WATER_TOWER.x + 1.6, 0, WATER_TOWER.z + 2.2], rotation: 0.6, scale: 1.4 }]} shadows={false} />
      {WRECKS.map((wreck, i) => (
        <Scan key={i} id="hornet_wreck" size={5.3} position={wreck.position} rotation={wreck.rotation} />
      ))}
      <Scan id="tyre_heap" size={7} position={[40, 0, -52]} rotation={0.4} />
      {/* A playground at the end of the residential row. The carousel turns when nobody watches. */}
      <Scan id="slide" size={3.4} position={[HOUSES.x + 24, 0, HOUSES.z - 4]} rotation={-0.6} />
      <Unseen id="carousel" position={[HOUSES.x + 29, 0, HOUSES.z - 1]}>
        {(node, t) => {
          node.rotation.y = t * 0.7
        }}
      </Unseen>
      {/* The motel's rocking chair, on the walkway outside room 15. */}
      <Unseen id="Rockingchair_01" position={chair}>
        {(node, t) => {
          node.rotation.set(Math.sin(t * 2.1) * 0.12, -Math.PI / 2, 0)
        }}
      </Unseen>
      {/* The wheelchair on the diner side: every time the visitor looks back, it is facing them. */}
      <Unseen id="wheelchair_01" position={wheelchair}>
        {(node) => {
          node.rotation.y = Math.atan2(carTelemetry.x - wheelchair[0], carTelemetry.z - wheelchair[2])
        }}
      </Unseen>
    </group>
  )
}

