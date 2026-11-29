import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group, Mesh, MeshBasicMaterial, PointLight } from 'three'
import { show } from '../../story/front/show.ts'
import { carTelemetry } from '../telemetry.ts'
import { MAST } from '../town.ts'

const TOP = 34
/** Radians a second the antenna turns while it broadcasts, and while it hunts for the car. */
const TURN = 0.35
const HUNT = 0.22

/**
 * WHM's mast: a red beacon flashing while the voice is on air, and the antenna array that keeps
 * turning after the transmitter dies, until it points at the Cadillac. Then it stops.
 */
export function Mast() {
  const antenna = useRef<Group>(null)
  const bulb = useRef<Mesh>(null)
  const light = useRef<PointLight>(null)
  const found = useRef(false)

  useFrame(({ clock }, delta) => {
    const blink = show.beacon && Math.floor(clock.elapsedTime * 3.2) % 2 === 0 ? 1 : 0
    if (light.current) light.current.intensity = blink * 40
    if (bulb.current) (bulb.current.material as MeshBasicMaterial).color.setScalar(0.15 + blink * 2.4).multiply({ r: 1, g: 0.18, b: 0.12 } as never)

    const arm = antenna.current
    if (!arm) return
    if (show.beacon) {
      arm.rotation.y += TURN * delta
      found.current = false
    } else if (show.antennaTracks && !found.current) {
      // Turn the short way round toward the car, slowly, and stop dead once it is pointing at it.
      const want = Math.atan2(carTelemetry.x - MAST.x, carTelemetry.z - MAST.z)
      const gap = Math.atan2(Math.sin(want - arm.rotation.y), Math.cos(want - arm.rotation.y))
      if (Math.abs(gap) < 0.02) found.current = true
      else arm.rotation.y += Math.sign(gap) * Math.min(Math.abs(gap), HUNT * delta)
    }
  })

  return (
    <group position={[MAST.x, 0, MAST.z]}>
      {/* A yagi array on a short boom: it reads as "pointing" from anywhere in town. */}
      <group ref={antenna} position-y={TOP - 1.2}>
        <mesh position={[0, 0, 1.6]} castShadow>
          <boxGeometry args={[0.12, 0.12, 3.6]} />
          <meshStandardMaterial color="#b8b2a6" metalness={0.6} roughness={0.4} />
        </mesh>
        {[0, 0.8, 1.6, 2.4, 3.2].map((z) => (
          <mesh key={z} position={[0, 0, z]} castShadow>
            <boxGeometry args={[1.8 - z * 0.25, 0.05, 0.05]} />
            <meshStandardMaterial color="#d8d0c0" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
      </group>
      <mesh ref={bulb} position-y={TOP + 0.35}>
        <sphereGeometry args={[0.32, 16, 12]} />
        <meshBasicMaterial color="#3a0a08" toneMapped={false} />
      </mesh>
      <pointLight ref={light} position-y={TOP + 0.35} color="#ff2a1a" distance={45} decay={1.6} intensity={0} />
    </group>
  )
}
