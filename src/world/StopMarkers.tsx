import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { DoubleSide, type Mesh } from 'three'
import { STOPS } from './town.ts'

/** Soft glowing rings painted on the ground where the car can park and go inside. */
export function StopMarkers() {
  const rings = useRef<(Mesh | null)[]>([])

  // Breathing glow, driven from the frame clock rather than React state.
  useFrame(({ clock }) => {
    const pulse = 0.55 + Math.sin(clock.elapsedTime * 2) * 0.25
    for (const ring of rings.current) {
      if (ring) ring.scale.setScalar(1 + (pulse - 0.55) * 0.12)
    }
  })

  return (
    <group>
      {STOPS.map((stop, index) => (
        <mesh
          key={stop.place}
          ref={(mesh) => {
            rings.current[index] = mesh
          }}
          position={[stop.x, 0.05, stop.z]}
          rotation-x={-Math.PI / 2}
        >
          <ringGeometry args={[stop.radius - 0.9, stop.radius - 0.55, 48]} />
          <meshStandardMaterial
            color="#f3d9a0"
            emissive="#ffcf7a"
            emissiveIntensity={1.6}
            transparent
            opacity={0.85}
            side={DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}
