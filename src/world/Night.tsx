import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CatmullRomCurve3, Color, DirectionalLight, Fog, TubeGeometry, Vector3, type PointLight } from 'three'
import { LAMPS } from './furniture.ts'
import { applyGlow } from './glow.ts'
import { OLD_RAMP, RED_LINE } from './town.ts'

const DAY = { fog: new Color('#b8a47f'), sun: 2.6, env: 0.75, lamps: 0, light: new Color('#ffdcae') }
// Moonlight: dark enough to be night, bright enough to read the shapes of the graves.
const NIGHT = { fog: new Color('#141b28'), sun: 0.42, env: 0.16, lamps: 34, light: new Color('#7d97c8') }
const LAMP_POSITIONS: [number, number, number][] = LAMPS.map((l) => [l.x, 5.2, l.z])

interface NightProps {
  readonly night: boolean
  /** The way out is open: the red line and its light. */
  readonly ramp: boolean
  /** Seconds for a full day-to-night (or back) transition. */
  readonly duration?: number
}

/** The directional light named here is dimmed as night falls. */
export const SUN_NAME = 'sun'

/**
 * The clock moves past 17:17: over about forty seconds the light drains to night,
 * streetlights come on, and the red line appears behind the motel.
 */
export function Night({ night, ramp, duration = 40 }: NightProps) {
  // Start in the right light, so the first frame never flashes daylight before night settles.
  const progress = useRef(night ? 1 : 0)
  const lamps = useRef<(PointLight | null)[]>([])
  const fogColor = useMemo(() => new Color(), [])
  const sunColor = useMemo(() => new Color(), [])
  const redLine = useMemo(
    () =>
      new TubeGeometry(
        new CatmullRomCurve3(RED_LINE.map(([x, z]) => new Vector3(x, 0.06, z))),
        48,
        0.35,
        6,
        false,
      ),
    [],
  )

  // The frame loop adjusts lights and fog in place, as three.js expects, rather than re-rendering React.
  useFrame(({ scene, clock }, delta) => {
    const target = night ? 1 : 0
    progress.current += Math.sign(target - progress.current) * Math.min(Math.abs(target - progress.current), delta / duration)
    const t = progress.current
    fogColor.copy(DAY.fog).lerp(NIGHT.fog, t)
    if (scene.fog instanceof Fog) scene.fog.color.copy(fogColor)
    if (scene.background instanceof Color) scene.background.copy(fogColor)
    scene.environmentIntensity = DAY.env + (NIGHT.env - DAY.env) * t
    const sun = scene.getObjectByName(SUN_NAME)
    if (sun instanceof DirectionalLight) {
      // The low sun drains into cold moonlight.
      sun.intensity = DAY.sun + (NIGHT.sun - DAY.sun) * t
      sun.color.copy(sunColor.copy(DAY.light).lerp(NIGHT.light, t))
    }
    applyGlow(t, clock.elapsedTime)
    // Lamps come on one by one as the light goes.
    lamps.current.forEach((lamp, index) => {
      if (lamp) lamp.intensity = t > 0.45 + index * 0.04 ? NIGHT.lamps : 0
    })
  })

  return (
    <group>
      {LAMP_POSITIONS.map((position, index) => (
        <pointLight
          key={index}
          ref={(light) => {
            lamps.current[index] = light
          }}
          position={position}
          color="#ffb060"
          distance={16}
          decay={2}
          intensity={0}
        />
      ))}
      {/* Always mounted: adding or removing a light recompiles every material in the town. */}
      <group visible={ramp}>
        <>
          <mesh geometry={redLine}>
            <meshStandardMaterial color="#8a1410" emissive="#ff2a1a" emissiveIntensity={2.2} />
          </mesh>
          {/* A column of red light over the old road, visible from anywhere in town. */}
          <mesh position={[OLD_RAMP.x, 30, OLD_RAMP.z]}>
            <cylinderGeometry args={[0.6, 2.4, 60, 24, 1, true]} />
            <meshBasicMaterial color="#ff3a24" transparent opacity={0.22} depthWrite={false} />
          </mesh>
        </>
      </group>
      <pointLight position={[OLD_RAMP.x, 3, OLD_RAMP.z]} color="#ff3020" intensity={ramp ? 80 : 0} distance={30} />
    </group>
  )
}
