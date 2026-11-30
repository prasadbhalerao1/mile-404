import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { lampLevels } from './lampLevels.ts'
import { Color, DirectionalLight, Fog, type PointLight } from 'three'
import { LAMPS } from './furniture.ts'
import { applyGlow } from './glow.ts'

const DAY = { fog: new Color('#b8a47f'), sun: 2.6, env: 0.75, lamps: 0, light: new Color('#ffdcae') }
// Moonlight: dark enough to be night, bright enough to read the shapes of the graves.
const NIGHT = { fog: new Color('#141b28'), sun: 0.42, env: 0.16, lamps: 34, light: new Color('#7d97c8') }
const LAMP_POSITIONS: [number, number, number][] = LAMPS.map((l) => [l.x, 5.2, l.z])

interface NightProps {
  readonly night: boolean
  /** Seconds for a full day-to-night (or back) transition. */
  readonly duration?: number
}

/** The directional light named here is dimmed as night falls. */
export const SUN_NAME = 'sun'

/**
 * The clock moves past 17:17: over about forty seconds the light drains to night,
 * streetlights come on, and the red line appears behind the motel.
 */
export function Night({ night, duration = 40 }: NightProps) {
  // Start in the right light, so the first frame never flashes daylight before night settles.
  const progress = useRef(night ? 1 : 0)
  const lamps = useRef<(PointLight | null)[]>([])
  const fogColor = useMemo(() => new Color(), [])
  const sunColor = useMemo(() => new Color(), [])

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
      if (lamp) lamp.intensity = (t > 0.45 + index * 0.04 ? NIGHT.lamps : 0) * (lampLevels[index] ?? 1)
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
          // No cut-off radius: physical falloff fades across every surface instead of stopping dead.
          distance={0}
          decay={2}
          intensity={0}
        />
      ))}
    </group>
  )
}
