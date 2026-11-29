import { useProgress } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { RingGeometry, type Mesh, type PointLight } from 'three'

interface LoadingIslandProps {
  /** Where the car will be: the island is drawn around it. */
  readonly at: { x: number; z: number }
  readonly visible: boolean
}

/**
 * The first thing anyone sees, drawn with no downloaded assets at all: a single sodium street
 * lamp in the dark, a pool of light on the asphalt, and a ring on the ground that closes as the
 * town streams in. Like Bruno Simon's loading ring, the progress bar is part of the world.
 */
export function LoadingIsland({ at, visible }: LoadingIslandProps) {
  const { progress } = useProgress()
  const ready = progress >= 100
  const bulb = useRef<PointLight>(null)
  const ring = useRef<Mesh>(null)
  const geometry = useMemo(
    () => new RingGeometry(4.6, 4.78, 128, 1, Math.PI / 2, Math.max(0.001, (progress / 100) * Math.PI * 2)),
    [progress],
  )

  // The lamp hums and flickers a little, the way old sodium lamps do.
  useFrame(({ clock }) => {
    if (!bulb.current) return
    const t = clock.elapsedTime
    const flicker = Math.sin(t * 37) * Math.sin(t * 13) > 0.92 ? 0.55 : 1
    bulb.current.intensity = 70 * flicker
    if (ring.current) ring.current.scale.setScalar(ready ? 1 + Math.sin(t * 2.4) * 0.015 : 1)
  })

  if (!visible) return null

  return (
    <group position={[at.x, 0, at.z]}>
      {/* Stand-in asphalt until the real road arrives, then it steps aside. */}
      {!ready && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.004} receiveShadow>
          <circleGeometry args={[7.5, 64]} />
          <meshStandardMaterial color="#2b2926" roughness={0.95} />
        </mesh>
      )}
      {/* Above kerb height, so the sidewalk never cuts through the ring. */}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.2} geometry={geometry}>
        <meshBasicMaterial color={ready ? '#ffd9a0' : '#ffb35c'} toneMapped={false} />
      </mesh>

      {/* The lamp post, beside where the car waits. */}
      <group position={[3.4, 0, 2.6]}>
        <mesh position-y={3} castShadow>
          <cylinderGeometry args={[0.07, 0.11, 6, 10]} />
          <meshStandardMaterial color="#26231f" roughness={0.6} metalness={0.5} />
        </mesh>
        <mesh position={[-0.6, 6, 0]} castShadow>
          <boxGeometry args={[1.4, 0.12, 0.12]} />
          <meshStandardMaterial color="#26231f" roughness={0.6} metalness={0.5} />
        </mesh>
        <mesh position={[-1.25, 5.82, 0]}>
          <sphereGeometry args={[0.2, 16, 12]} />
          <meshBasicMaterial color="#ffc06a" toneMapped={false} />
        </mesh>
        <pointLight ref={bulb} position={[-1.25, 5.6, 0]} color="#ffae55" distance={16} decay={2} intensity={70} castShadow />
      </group>
    </group>
  )
}
