import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CanvasTexture, SRGBColorSpace, type MeshBasicMaterial, type PointLight } from 'three'
import { carTelemetry } from './telemetry.ts'
import { STOPS } from './town.ts'

/** A soft round pool of porch light, painted once. */
function poolTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,200,130,0.9)')
  grad.addColorStop(0.5, 'rgba(255,170,90,0.35)')
  grad.addColorStop(1, 'rgba(255,170,90,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/**
 * Where you can go in: a porch light over each door and a warm pool of light where the car
 * stops. Both brighten as the car comes near, so nothing needs a marker painted on the road.
 */
export function Entrances({ night }: { night: boolean }) {
  const texture = useMemo(() => poolTexture(), [])
  const pools = useRef<(MeshBasicMaterial | null)[]>([])
  const bulbs = useRef<(PointLight | null)[]>([])

  useFrame(() => {
    STOPS.forEach((stop, i) => {
      const distance = Math.hypot(carTelemetry.x - stop.x, carTelemetry.z - stop.z)
      const near = Math.max(0, Math.min(1, 1 - (distance - stop.radius) / (stop.radius * 3)))
      const pool = pools.current[i]
      // After dark the doors stop answering: the pools go out, but the lights stay in the scene at zero.
      if (pool) pool.opacity = night ? 0 : 0.18 + near * 0.55
      const bulb = bulbs.current[i]
      if (bulb) bulb.intensity = night ? 0 : 4 + near * 12
    })
  })

  return (
    <group>
      {STOPS.map((stop, i) => {
        // Hang the lamp on the wall, just off the door, on the street side.
        const out = Math.sign(stop.x - stop.door.x)
        return (
          <group key={stop.place}>
            {/* Just above the kerb (0.14 m), so the pool lies over sidewalk and lot alike instead
                of disappearing under the raised concrete. */}
            <mesh position={[stop.x, 0.16, stop.z]} rotation-x={-Math.PI / 2} renderOrder={2}>
              <planeGeometry args={[stop.radius * 2.2, stop.radius * 2.2]} />
              <meshBasicMaterial
                ref={(m) => {
                  pools.current[i] = m
                }}
                map={texture}
                transparent
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            {stop.porch !== false && (
              <mesh position={[stop.door.x + out * 0.12, 2.75, stop.door.z + 0.9]}>
                <sphereGeometry args={[0.13, 12, 8]} />
                <meshBasicMaterial color="#ffd08a" toneMapped={false} />
              </mesh>
            )}
            <pointLight
              ref={(l) => {
                bulbs.current[i] = l
              }}
              position={[stop.door.x + out * 1.2, 2.6, stop.door.z]}
              color="#ffb868"
              distance={0}
              decay={2}
              intensity={6}
            />
          </group>
        )
      })}
    </group>
  )
}
