import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Frustum, Matrix4, Object3D, Sphere, Vector3, type InstancedMesh } from 'three'
import { carTelemetry } from '../telemetry.ts'
import { FRONTAGE, RED_LINE, buildingAt, roomDoorZ } from '../town.ts'
import { figureGeometry, type FigureKind } from './figures.ts'

export type Haunt = 'off' | 'back' | 'night'

interface Station {
  readonly x: number
  readonly z: number
  readonly kind: FigureKind
  /** 'car' turns to face the visitor whenever unseen; 'motel' is the night shift's vigil. */
  readonly face: 'car' | 'motel'
}

const MOTEL = { x: FRONTAGE + 7.5, z: roomDoorZ(3) }
const KINDS: FigureKind[] = ['man', 'woman', 'man', 'child', 'woman', 'man']

// In the order they appear: the more the visitor has done, the more of the town is out.
const STATIONS: Station[] = [
  { x: 64, z: -62, kind: 'man', face: 'motel' }, // in the lot, back turned, looking toward town
  { x: 2, z: -40, kind: 'man', face: 'car' }, // in the road ahead, on the way in
  { x: -FRONTAGE - 0.8, z: -15, kind: 'woman', face: 'car' }, // at the diner window
  { x: FRONTAGE + 1.5, z: -6, kind: 'child', face: 'car' }, // by the payphone
  { x: -3, z: 4, kind: 'man', face: 'motel' }, // the night shift, at the crossroads
  { x: -1, z: 6.5, kind: 'woman', face: 'motel' },
  { x: 1.5, z: 9, kind: 'man', face: 'motel' },
  { x: MOTEL.x + 0.9, z: roomDoorZ(1), kind: 'woman', face: 'car' }, // on the motel walkway
  { x: MOTEL.x + 0.9, z: roomDoorZ(5), kind: 'man', face: 'car' },
  { x: -FRONTAGE - 7, z: 57, kind: 'man', face: 'car' }, // on the church steps
  { x: -36.5, z: -18.5, kind: 'child', face: 'car' }, // under the water tower
  { x: FRONTAGE + 4, z: -18, kind: 'man', face: 'car' }, // under the gas station canopy
  { x: -FRONTAGE - 0.8, z: 40, kind: 'woman', face: 'car' }, // outside WHM
  { x: 0, z: 30, kind: 'man', face: 'motel' },
  { x: -2.5, z: 22, kind: 'woman', face: 'motel' },
  { x: -FRONTAGE - 0.8, z: -33, kind: 'man', face: 'car' }, // outside the bank
  { x: FRONTAGE + 0.8, z: -42, kind: 'woman', face: 'car' }, // outside the laundromat
  { x: -64, z: 26, kind: 'child', face: 'car' }, // in the drive-in rows
  { x: -60, z: 33, kind: 'man', face: 'car' },
]

/** Both verges of the red line: the whole town turned out to watch the visitor leave. */
function verges(): Station[] {
  const out: Station[] = []
  for (let i = 0; i < RED_LINE.length - 1; i++) {
    const [ax, az] = RED_LINE[i]!
    const [bx, bz] = RED_LINE[i + 1]!
    const len = Math.hypot(bx - ax, bz - az)
    const nx = -(bz - az) / len
    const nz = (bx - ax) / len
    for (let t = 0.2; t < 1; t += 0.3) {
      const x = ax + (bx - ax) * t
      const z = az + (bz - az) * t
      for (const side of [-1, 1]) out.push({ x: x + nx * 4.5 * side, z: z + nz * 4.5 * side, kind: KINDS[out.length % KINDS.length]!, face: 'car' })
    }
  }
  return out
}
const VERGES = verges()

interface ResidentsProps {
  readonly haunt: Haunt
  /** How far the night has gone: loops of the town plus story steps. More of them come out. */
  readonly escalation: number
  /** The way out is open: the verges fill. */
  readonly leaving: boolean
}

const MAX = STATIONS.length + VERGES.length + 1

// One town per page, so the townspeople's state lives at module scope, outside React.
const STATE = { follower: { x: 0, z: -20, placed: false }, yaw: new Map<number, number>() }
const SCRATCH = { frustum: new Frustum(), m: new Matrix4(), sphere: new Sphere(new Vector3(), 1.4), o: new Object3D() }
const HIDDEN = new Matrix4().makeScale(0, 0, 0)

/**
 * The townspeople. The one rule: nothing moves while it is on screen. Off screen they turn to face
 * the car, more of them come out, and one of them is always a little closer behind than before.
 */
export function Residents({ haunt, escalation, leaving }: ResidentsProps) {
  const camera = useThree((state) => state.camera)
  const meshes = useRef<Partial<Record<FigureKind, InstancedMesh | null>>>({})

  const cast = useMemo(() => {
    if (haunt === 'off') return []
    const count = haunt === 'back' ? 6 + escalation * 3 : 4 + escalation * 3
    const shown = STATIONS.slice(0, Math.min(STATIONS.length, count))
    return leaving ? [...shown, ...VERGES] : shown
  }, [haunt, escalation, leaving])

  useEffect(() => {
    STATE.follower.placed = false
  }, [haunt])

  useFrame(() => {
    const { frustum, m, sphere, o } = SCRATCH
    m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(m)
    const seen = (x: number, z: number): boolean => frustum.intersectsSphere(sphere.set(sphere.center.set(x, 1, z), 2.5))

    // The follower: whenever it is out of sight and far enough, it is somewhere new, a little
    // closer, always behind the car.
    const f = STATE.follower
    if (haunt !== 'off' && !seen(f.x, f.z)) {
      const d = Math.hypot(f.x - carTelemetry.x, f.z - carTelemetry.z)
      if (!f.placed || d > 26) {
        const behind = Math.max(16, Math.min(24, d - 3))
        const x = carTelemetry.x - Math.sin(carTelemetry.heading) * behind
        const z = carTelemetry.z - Math.cos(carTelemetry.heading) * behind
        if (!buildingAt(x, z, 1)) {
          f.x = x
          f.z = z
          f.placed = true
        }
      }
    }

    const counts: Record<FigureKind, number> = { man: 0, woman: 0, child: 0 }
    const place = (index: number, station: Station): void => {
      const mesh = meshes.current[station.kind]
      if (!mesh) return
      const visible = seen(station.x, station.z)
      // Only turned while unseen: nobody ever watches one of them move.
      let yaw = STATE.yaw.get(index)
      if (yaw === undefined || !visible) {
        const target = station.face === 'motel' ? MOTEL : carTelemetry
        yaw = Math.atan2(target.x - station.x, target.z - station.z)
        STATE.yaw.set(index, yaw)
      }
      o.position.set(station.x, 0, station.z)
      o.rotation.set(0, yaw, 0)
      o.updateMatrix()
      mesh.setMatrixAt(counts[station.kind]++, o.matrix)
    }
    cast.forEach((station, index) => place(index, station))
    if (haunt !== 'off' && f.placed) place(MAX, { x: f.x, z: f.z, kind: 'man', face: 'car' })

    for (const kind of Object.keys(counts) as FigureKind[]) {
      const mesh = meshes.current[kind]
      if (!mesh) continue
      for (let i = counts[kind]; i < mesh.count; i++) mesh.setMatrixAt(i, HIDDEN)
      mesh.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      {(['man', 'woman', 'child'] as const).map((kind) => (
        <instancedMesh
          key={kind}
          ref={(mesh) => {
            meshes.current[kind] = mesh
          }}
          args={[figureGeometry(kind), undefined, MAX]}
          frustumCulled={false}
          castShadow
        >
          <meshStandardMaterial vertexColors roughness={0.95} />
        </instancedMesh>
      ))}
    </group>
  )
}
