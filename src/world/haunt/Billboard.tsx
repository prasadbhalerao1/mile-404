import { useModel } from '../loadModel.ts'
import { Clone } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { Box3, Mesh, type Object3D, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three'
import { BILLBOARD } from '../../lore/scares.ts'
import { reducedMotion } from './scares.ts'
import { signTexture } from '../signs.ts'

// The 404's first image: a dead roadside billboard ahead of the car. A few seconds after the
// visitor can drive, its lamps stutter on and it is advertising the road they typed.

const SCALE = 1.3
/** Seconds after mounting before the lamps catch, and how long they stutter. */
const LIGHT_AT = 6
const STUTTER = 1.6

interface BillboardProps {
  readonly road: string
  /** How many broken roads this browser has found: the copy changes as they come back. */
  readonly visits: number
  readonly position: readonly [number, number]
  readonly rotation: number
}

export function Billboard({ road, visits, position, rotation }: BillboardProps) {
  const { scene: source } = useModel('/assets/models/billboard.glb')
  // The scan came with someone else's advert on it: paper over every printed face.
  const scene = useMemo(() => {
    const copy = source.clone(true)
    copy.traverse((o: Object3D) => {
      if (o instanceof Mesh) o.material = new MeshStandardMaterial({ color: '#4a443d', roughness: 0.9, metalness: 0.3 })
    })
    return copy
  }, [source])
  const box = useMemo(() => new Box3().setFromObject(scene), [scene])
  const size = box.getSize(new Vector3())
  const lines = BILLBOARD(road, visits)
  const face = useMemo(() => {
    const texture = signTexture(lines, { background: '#f1e6d6', ink: '#12090c', font: '"Alfa Slab One", serif', border: '#ff5c61' }, 1024, 512)
    return new MeshBasicMaterial({ map: texture, toneMapped: false, color: '#050505' })
  }, [lines])
  const still = useMemo(() => reducedMotion(), [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime - LIGHT_AT
    // Dark, then a stutter, then steady with the faint hum of old tubes.
    const on = t < 0 ? 0 : t < STUTTER && !still ? (Math.sin(t * 47) + Math.sin(t * 23) > 0.6 ? 1 : 0.08) : 0.92 + (still ? 0 : Math.sin(t * 90) * 0.04)
    face.color.setScalar(0.04 + on * 0.9)
  })

  // The panel is the top part of the model: cover its face with ours.
  const panel = { w: size.x * 0.98, h: size.y * 0.46, y: box.max.y - size.y * 0.23, z: box.max.z + 0.03 }
  return (
    <group position={[position[0], 0, position[1]]} rotation-y={rotation} scale={SCALE}>
      <Clone object={scene} position={[-(box.min.x + box.max.x) / 2, -box.min.y, 0]} castShadow />
      <mesh position={[0, panel.y - box.min.y, panel.z]} material={face}>
        <planeGeometry args={[panel.w, panel.h]} />
      </mesh>
    </group>
  )
}
