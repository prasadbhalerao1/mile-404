import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { lampLevels } from './lampLevels.ts'
import { AdditiveBlending, Color, DirectionalLight, Fog, type HemisphereLight, type MeshBasicMaterial, type PointLight } from 'three'
import { LAMPS } from './furniture.ts'
import { applyGlow } from './glow.ts'
import { lightPool } from './lightPool.ts'

const DAY = {
  fog: new Color('#c5ac7f'),
  sun: 2.72,
  env: 0.76,
  light: new Color('#ffd5a1'),
  sky: new Color('#d9e4ed'),
  ground: new Color('#72503a'),
  fill: 0.44,
}
const NIGHT = {
  fog: new Color('#172432'),
  sun: 0.58,
  env: 0.25,
  lamps: 43,
  light: new Color('#9bb6dd'),
  sky: new Color('#9ab7d9'),
  ground: new Color('#52382d'),
  fill: 0.32,
}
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
  const pools = useRef<(MeshBasicMaterial | null)[]>([])
  const sky = useRef<HemisphereLight>(null)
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
    if (sky.current) {
      sky.current.color.copy(DAY.sky).lerp(NIGHT.sky, t)
      sky.current.groundColor.copy(DAY.ground).lerp(NIGHT.ground, t)
      sky.current.intensity = DAY.fill + (NIGHT.fill - DAY.fill) * t
    }
    applyGlow(t, clock.elapsedTime)
    for (let i = 0; i < LAMP_POSITIONS.length; i++) {
      const level = (t > 0.45 + i * 0.04 ? 1 : 0) * (lampLevels[i] ?? 1)
      const pool = pools.current[i]
      if (pool) pool.opacity = level * 0.16
      const lamp = lamps.current[i]
      if (lamp) lamp.intensity = NIGHT.lamps * level
    }
  })

  return (
    <group>
      <hemisphereLight ref={sky} args={[DAY.sky, DAY.ground, DAY.fill]} />
      {LAMP_POSITIONS.map(([x, , z], i) => (
        <mesh key={i} position={[x, 0.155, z]} rotation-x={-Math.PI / 2} renderOrder={1}>
          <planeGeometry args={[13, 13]} />
          <meshBasicMaterial
            ref={(material) => { pools.current[i] = material }}
            map={lightPool()}
            color="#eea65d"
            blending={AdditiveBlending}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
      {LAMP_POSITIONS.map((position, index) => (
        <pointLight
          key={index}
          ref={(light) => {
            lamps.current[index] = light
          }}
          position={position}
          color="#ffbc77"
          distance={28}
          decay={2}
          intensity={0}
        />
      ))}
    </group>
  )
}
