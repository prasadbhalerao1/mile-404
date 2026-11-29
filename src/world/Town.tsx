import { useTexture } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, type Material, type MeshStandardMaterialParameters } from 'three'
import { getTown } from './architecture/buildings.ts'
import { RUIN } from './haunt/ruin.ts'
import type { KitMaterial } from './architecture/kit.ts'
import { registerGlow, strike } from './glow.ts'
import { useSurface } from './materials.ts'
import { townMaterials } from './townMaterials.ts'
import { BuildingModels } from './BuildingModels.tsx'
import { signTexture, type SignStyle } from './signs.ts'

interface SignProps {
  readonly lines: readonly string[]
  readonly style: SignStyle
  readonly position: [number, number, number]
  readonly rotation?: number
  readonly size: [number, number]
  /** How brightly it glows once lit; 0 for a painted sign. */
  readonly glow?: number
  /** Its turn to light at dusk: 0 first. */
  readonly delay?: number
  /** Lit by day as well as by night. */
  readonly always?: boolean
  /** Hanging crooked, about its own face. */
  readonly roll?: number
}

export function Sign({ lines, style, position, rotation = 0, size, glow = 0, delay = 2, always = false, roll = 0 }: SignProps) {
  const texture = useMemo(() => signTexture(lines, style), [lines, style])
  const material = useRef<MeshStandardMaterial>(null)
  const back = useRef<MeshStandardMaterial>(null)
  useEffect(() => {
    if (!glow) return
    return registerGlow((night, time) => {
      const lit = always ? 1 : strike(night, delay, time, position[0])
      const intensity = glow * (0.08 + lit * (always ? 0.9 : 1.1))
      if (material.current) material.current.emissiveIntensity = intensity
      if (back.current) back.current.emissiveIntensity = intensity
    })
  }, [glow, delay, always, position])
  // Two faces back to back, each the right way round, so the sign never reads mirrored.
  return (
    <group position={position} rotation={[0, rotation, roll]}>
      {[0, Math.PI].map((turn) => (
        <mesh key={turn} rotation-y={turn} castShadow={turn === 0}>
          <planeGeometry args={size} />
          <meshStandardMaterial
            ref={turn === 0 ? material : back}
            map={texture}
            emissiveMap={glow ? texture : null}
            emissive={glow ? '#ffffff' : '#000000'}
            emissiveIntensity={glow * 0.08}
            roughness={0.55}
          />
        </mesh>
      ))}
    </group>
  )
}

/** The kit's materials. Textured walls are tinted per building through vertex colours. */
function useKitMaterials(): Record<KitMaterial, Material> {
  const stucco = useSurface('white_stucco', 1)
  const brick = useSurface('red_brick', 1)
  const metal = useSurface('corrugated_iron', 1)
  const concrete = useSurface('concrete_floor_worn_001', 1)
  // Painted clapboard: the planks' relief without their brown, so the paint colour shows.
  const planks = useTexture('/assets/textures/weathered_brown_planks/nor.webp', (t) => {
    t.wrapS = t.wrapT = RepeatWrapping
  })
  const materials = useMemo(() => {
    const neon = (scale: number): MeshBasicMaterial => {
      const m = new MeshBasicMaterial({ vertexColors: true, toneMapped: false })
      m.color.setScalar(scale)
      return m
    }
    return {
      stucco: { ...stucco, vertexColors: true },
      brick: { ...brick, vertexColors: true },
      metal: { ...metal, vertexColors: true },
      concrete: { ...concrete, vertexColors: true },
      planks: { normalMap: planks, vertexColors: true, roughness: 0.85 },
      trim: { vertexColors: true, roughness: 0.6 },
      roof: { vertexColors: true, roughness: 0.95 },
      glass: { color: '#1b2125', roughness: 0.06, metalness: 0.7 },
      lit: { color: '#3d3326', emissive: '#ffc27a', emissiveIntensity: 0.12, roughness: 0.1, metalness: 0.3 },
      chrome: { vertexColors: true, metalness: 1, roughness: 0.2 },
      fabric: { vertexColors: true, roughness: 0.95, side: DoubleSide },
      neon: neon(0.14),
      neonAlways: neon(2.6),
    }
  }, [stucco, brick, metal, concrete, planks])
  return useMemo(() => {
    const out = {} as Record<KitMaterial, Material>
    for (const [key, params] of Object.entries(materials)) {
      out[key as KitMaterial] = params instanceof MeshBasicMaterial ? params : standard(params)
    }
    return out
  }, [materials])
}

const standard = (params: MeshStandardMaterialParameters): MeshStandardMaterial => new MeshStandardMaterial(params)

/** Hollow Mile itself: every building in one pass, a dozen draw calls, and all their signs. */
/** The town; `ruined` is the back-door town, the same buildings left to rot. */
export function Town({ roadName, ruined = false }: { roadName: string; ruined?: boolean }) {
  const kit = getTown(ruined ? RUIN : undefined)
  const geometries = useMemo(() => kit.merged(), [kit])
  const materials = useKitMaterials()
  useEffect(() => {
    townMaterials.current = materials
  }, [materials])

  // Windows and neon follow the clock: dark glass by day, warm light and colour after dusk.
  useEffect(() => {
    const lit = materials.lit as MeshStandardMaterial
    const neon = materials.neon as MeshBasicMaterial
    return registerGlow((night, time) => {
      lit.emissiveIntensity = 0.12 + strike(night, 1.5, time) * 0.75
      neon.color.setScalar(0.14 + strike(night, 0, time, 3) * 2.8)
    })
  }, [materials])

  return (
    <group>
      {[...geometries].map(([key, geometry]) => (
        <mesh key={key} geometry={geometry} material={materials[key]} castShadow={key !== 'neon' && key !== 'neonAlways'} receiveShadow />
      ))}
      {kit.signs.map((sign, i) => (
        <Sign
          key={i}
          lines={sign.lines}
          style={{ background: sign.background, ink: sign.ink, font: sign.font, border: sign.border }}
          position={[sign.position.x, sign.position.y, sign.position.z]}
          rotation={sign.rotation}
          size={sign.size}
          glow={sign.glow}
          delay={sign.delay}
          always={sign.always}
          roll={sign.roll}
        />
      ))}
      {kit.lights.map((light, i) => (
        <pointLight key={i} position={light.position} color={light.color} intensity={light.intensity} distance={light.distance} decay={2} />
      ))}
      <BuildingModels ruined={ruined} />
      <RoadSigns roadName={roadName} />
    </group>
  )
}

const CREAM: SignStyle = { background: '#f1e9d6', ink: '#2b2926', font: '"Alfa Slab One", serif', border: '#a52d27' }
const HIGHWAY: SignStyle = { background: '#2f5d4a', ink: '#f1e9d6', font: '"Overpass Variable", sans-serif', border: '#f1e9d6' }

/** The road in: the welcome sign, the road the visitor came by, and the road that isn't there. */
function RoadSigns({ roadName }: { roadName: string }) {
  return (
    <group>
      <Sign lines={['WELCOME TO HOLLOW MILE', 'POP. 1,214']} style={CREAM} position={[7.8, 3.2, -66]} rotation={Math.PI} size={[8, 3]} glow={0.5} delay={1} />
      <Sign lines={[roadName, 'NEXT TURN']} style={HIGHWAY} position={[-7.6, 4, -82]} rotation={Math.PI} size={[9, 2.4]} />
      <Sign lines={['STOP AT HOLLOW MILE', "YOU'RE ALREADY HERE"]} style={{ ...CREAM, background: '#d7a94a', border: '#2b2926' }} position={[-14, 7, 76]} size={[12, 4]} />
      {/* At the west end of Depot Street: a highway shield for a road that ends in sand. */}
      <Sign lines={['US 66 WEST', 'ROAD CLOSED 1961']} style={HIGHWAY} position={[-84, 2.6, 7]} rotation={Math.PI / 2} size={[3.6, 1.6]} />
      <Sign lines={['BARSTOW 0', 'NEEDLES 0']} style={HIGHWAY} position={[84, 2.6, -7]} rotation={-Math.PI / 2} size={[3.2, 1.3]} />
    </group>
  )
}
