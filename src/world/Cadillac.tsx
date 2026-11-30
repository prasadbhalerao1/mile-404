import { Clone } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { AdditiveBlending, Color, type Group, type MeshBasicMaterial, type SpotLight, type SpriteMaterial } from 'three'
import { CAR_MODEL, useOpaqueCar } from './carModel.ts'
import { film } from './film/drive.ts'
import { preloadModel } from './loadModel.ts'
import { lightPool } from './lightPool.ts'

preloadModel(CAR_MODEL)
const HEADLAMP = new Color('#fff1c8')
const TAILLAMP = new Color('#ff2a1a')
// Centre of the two glass bowls measured against the Cadillac mesh in car space.
const HEADLIGHT_X = [-0.724, 0.724]
const LAMPS = [...HEADLIGHT_X.map((x) => ({ x, y: 0.773, z: 2.592, front: true })), ...[-0.70, 0.70].map((x) => ({ x, y: 0.95, z: -2.73, front: false }))]

/** The credited 1953 Cadillac and its warm headlamp and red tail-light lenses. */
export function CadillacBody() {
  const car = useOpaqueCar()
  const lenses = useRef<MeshBasicMaterial[]>([])
  const halos = useRef<SpriteMaterial[]>([])
  useFrame(() => {
    for (let i = 0; i < lenses.current.length; i++) {
      lenses.current[i]?.color.copy(i < 2 ? HEADLAMP : TAILLAMP).multiplyScalar(0.035 + film.headlights * (i < 2 ? 1.55 : 0.9))
    }
    for (const halo of halos.current) {
      if (halo) halo.opacity = film.headlights * 0.26
    }
  })
  return (
    <>
      <mesh position={[0, 0.028, 0]} rotation-x={-Math.PI / 2} renderOrder={1}>
        <planeGeometry args={[3.4, 6.8]} />
        <meshBasicMaterial map={lightPool()} color="#080706" transparent opacity={0.66} depthWrite={false} />
      </mesh>
      <Clone object={car} position={[0.09, 0, 0.24]} castShadow receiveShadow />
      {LAMPS.map(({ x, y, z, front }, i) => (
        <mesh key={i} position={[x, y, z]} rotation-y={front ? 0 : Math.PI}>
          <circleGeometry args={[front ? 0.074 : 0.056, 24]} />
          <meshBasicMaterial ref={(material) => { if (material) lenses.current[i] = material }} toneMapped={false} />
        </mesh>
      ))}
      {HEADLIGHT_X.map((x, i) => (
        <sprite key={x} position={[x, 0.773, 2.614]} scale={[0.57, 0.57, 1]}>
          <spriteMaterial ref={(material) => { if (material) halos.current[i] = material }} map={lightPool()} color="#ffd090" transparent opacity={0} depthWrite={false} blending={AdditiveBlending} />
        </sprite>
      ))}
    </>
  )
}

export function CadillacLights() {
  const left = useRef<SpotLight>(null)
  const right = useRef<SpotLight>(null)
  const target = useRef<Group>(null)
  useFrame(() => {
    if (!target.current || !left.current || !right.current) return
    left.current.target = right.current.target = target.current
    left.current.intensity = right.current.intensity = 60 * film.headlights
  })
  return (
    <>
      <group ref={target} position={[0, 0, 14]} />
      {HEADLIGHT_X.map((x, i) => (
        <spotLight key={x} ref={i === 0 ? left : right} position={[x, 0.773, 2.614]} angle={0.46} penumbra={0.6} distance={44} intensity={60} color="#ffe4b0" />
      ))}
    </>
  )
}
