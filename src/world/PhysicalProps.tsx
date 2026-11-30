import { useModel } from './loadModel.ts'
import { canonical } from './canonical.ts'
import { useFrame } from '@react-three/fiber'
import { use, useMemo, useRef } from 'react'
import { Box3, BufferGeometry, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector3, type Material } from 'three'
import { Kit } from './architecture/kit.ts'
import type { PropKind } from './furniture.ts'
import { PROP_SHAPES, loadSimulation } from './simulation.ts'

const model = (id: string): string => `/assets/models/${id}.glb`

/** Procedural props, built centred on their collider so the picture and the physics agree. */
function procedural(kind: PropKind): BufferGeometry {
  const k = new Kit()
  const { y: h } = PROP_SHAPES[kind].half
  if (kind === 'cone') {
    k.box('trim', 0, -h + 0.02, 0, 0.5, 0.04, 0.5, '#d4541c')
    k.cylinder('trim', 0, 0, 0, 0.22, h * 2 - 0.04, '#e8632a', 16, 0.03)
    k.cylinder('trim', 0, 0.05, 0, 0.13, 0.14, '#f2efe6', 16, 0.1)
  } else if (kind === 'can') {
    k.cylinder('trim', 0, 0, 0, 0.29, h * 2 - 0.06, '#9ea3a4', 14, 0.3)
    k.cylinder('trim', 0, h - 0.02, 0, 0.32, 0.05, '#8a8f90', 14)
    for (const y of [-h * 0.5, 0, h * 0.5]) k.cylinder('trim', 0, y, 0, 0.305, 0.04, '#7f8485', 14)
  } else if (kind === 'mailbox') {
    k.box('trim', 0, -h * 0.25, 0, 0.1, h * 1.5, 0.1, '#5a4632')
    k.box('trim', 0, h * 0.72, 0, 0.36, 0.3, 0.55, '#c8382f')
    k.tube('trim', 0, h * 0.86, 0, 0.18, 0.55, '#c8382f', true, 10)
    k.box('trim', 0.2, h * 0.9, 0.1, 0.02, 0.24, 0.06, '#e8c34a')
  } else {
    // A section of picket fence, paint mostly gone.
    for (const y of [-h * 0.35, h * 0.35]) k.box('trim', 0, y, 0, 2, 0.08, 0.04, '#d9d2c2')
    for (let x = -0.9; x <= 0.91; x += 0.3) k.box('trim', x, 0, 0.03, 0.09, h * 2, 0.025, '#e6e0d2')
  }
  return k.merged().get('trim')!
}

/** Scanned props, scaled and centred to fit their collider exactly. */
function fitted(scene: { traverse: (fn: (o: unknown) => void) => void }, kind: PropKind): [BufferGeometry, Material] {
  let found: Mesh | null = null
  scene.traverse((o) => {
    if (!found && o instanceof Mesh) found = o
  })
  const mesh = found as unknown as Mesh
  mesh.updateWorldMatrix(true, false)
  const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
  const box = new Box3().setFromBufferAttribute(geometry.getAttribute('position') as never)
  const size = box.getSize(new Vector3())
  const centre = box.getCenter(new Vector3())
  const { half } = PROP_SHAPES[kind]
  geometry.translate(-centre.x, -centre.y, -centre.z)
  geometry.scale((half.x * 2) / size.x, (half.y * 2) / size.y, (half.z * 2) / size.z)
  return [geometry, canonical(mesh.material as Material)]
}

function PropSet({ kind, geometry, material }: { kind: PropKind; geometry: BufferGeometry; material: Material }) {
  const { props } = use(loadSimulation())
  const bodies = props.get(kind) ?? []
  const mesh = useRef<InstancedMesh>(null)
  const scratch = useRef({ m: new Matrix4(), p: new Vector3(), q: new Quaternion(), s: new Vector3(1, 1, 1), first: true }).current

  // Only bodies that are awake are copied to the GPU; sleeping ones cost nothing.
  useFrame(() => {
    const target = mesh.current
    if (!target) return
    let changed = false
    bodies.forEach((body, i) => {
      if (!scratch.first && body.isSleeping()) return
      const t = body.translation()
      const r = body.rotation()
      scratch.m.compose(scratch.p.set(t.x, t.y, t.z), scratch.q.set(r.x, r.y, r.z, r.w), scratch.s)
      target.setMatrixAt(i, scratch.m)
      changed = true
    })
    scratch.first = false
    if (changed) target.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[geometry, material, bodies.length]} castShadow receiveShadow frustumCulled={false} />
}

/** Everything loose in town: cones, cans, mailboxes, fences, crates and barrels. */
export function PhysicalProps() {
  const crate = useModel(model('wooden_crate_01'))
  const barrel = useModel(model('Barrel_01'))
  const can = useModel(model('metal_trash_can'))
  const sets = useMemo(() => {
    const painted = new MeshStandardMaterial({ vertexColors: true, roughness: 0.65 })
    const kinds: PropKind[] = ['cone', 'mailbox', 'fence']
    return [
      ...kinds.map((kind) => ({ kind, geometry: procedural(kind), material: painted as Material })),
      { kind: 'crate' as const, ...pair(fitted(crate.scene, 'crate')) },
      { kind: 'barrel' as const, ...pair(fitted(barrel.scene, 'barrel')) },
      { kind: 'can' as const, ...pair(fitted(can.scene, 'can')) },
    ]
  }, [crate.scene, barrel.scene, can.scene])
  return (
    <group>
      {sets.map((set) => (
        <PropSet key={set.kind} {...set} />
      ))}
    </group>
  )
}

const pair = ([geometry, material]: [BufferGeometry, Material]): { geometry: BufferGeometry; material: Material } => ({ geometry, material })
