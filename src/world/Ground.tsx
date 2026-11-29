import { useMemo } from 'react'
import { CanvasTexture, DoubleSide, SRGBColorSpace } from 'three'
import { Kit } from './architecture/kit.ts'
import { useSurface } from './materials.ts'
import { ALLEYS, CROSS_SIDEWALK_EXTENT, FRONTAGE, HALF_SIZE, LOOP, LOTS, ROADS, ROAD_WIDTH, SIDEWALK, SPURS, type Rect } from './town.ts'

const SIZE = HALF_SIZE * 2 + 80
/** Roads that run off the map are drawn to the edge of the ground. */
const clip = (r: Rect): Rect => ({ x0: Math.max(r.x0, -SIZE / 2), x1: Math.min(r.x1, SIZE / 2), z0: Math.max(r.z0, -SIZE / 2), z1: Math.min(r.z1, SIZE / 2) })
const CURB = 0.14
const R = ROAD_WIDTH / 2

/** A flat patch of a scanned surface, tiled to real-world scale. */
function Patch({ rect, surface, y, tint, scale = 4 }: { rect: Rect; surface: Parameters<typeof useSurface>[0]; y: number; tint?: string; scale?: number }) {
  const w = rect.x1 - rect.x0
  const d = rect.z1 - rect.z0
  const maps = useSurface(surface, w / scale, d / scale)
  return (
    <mesh position={[(rect.x0 + rect.x1) / 2, y, (rect.z0 + rect.z1) / 2]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial {...maps} color={tint ?? '#ffffff'} />
    </mesh>
  )
}

/** Raised concrete sidewalks with a kerb, broken where the streets cross. */
function Sidewalks() {
  const pieces = useMemo(() => {
    const out: Rect[] = []
    // Main Street's sidewalks run up to the loop road, not across it.
    const far = LOOP - ROAD_WIDTH / 2
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? -FRONTAGE : R
      for (const [z0, z1] of [[-far, -FRONTAGE], [FRONTAGE, far]] as const) out.push({ x0, x1: x0 + SIDEWALK, z0, z1 })
      const z0 = side < 0 ? -FRONTAGE : R
      for (const [x0b, x1b] of [[-CROSS_SIDEWALK_EXTENT, -R], [R, CROSS_SIDEWALK_EXTENT]] as const) out.push({ x0: x0b, x1: x1b, z0, z1: z0 + SIDEWALK })
    }
    return out
  }, [])
  const concrete = useSurface('concrete_floor_worn_001', 1, 12)
  return (
    <group>
      {pieces.map((p, i) => {
        const w = p.x1 - p.x0
        const d = p.z1 - p.z0
        return (
          <mesh key={i} position={[(p.x0 + p.x1) / 2, CURB / 2, (p.z0 + p.z1) / 2]} receiveShadow castShadow>
            <boxGeometry args={[w, CURB, d]} />
            <meshStandardMaterial {...concrete} color="#e2dccd" />
          </mesh>
        )
      })}
    </group>
  )
}

/** Road paint: faded centre lines, crosswalks, stop bars and parking bays, one draw call. */
function Paint() {
  const geometry = useMemo(() => {
    const k = new Kit()
    const yellow = '#c9a548'
    const white = '#d9d4c4'
    for (let z = -SIZE / 2; z < SIZE / 2; z += 9) if (Math.abs(z) > FRONTAGE + 2) k.box('trim', 0, 0.012, z, 0.16, 0.01, 3.2, yellow)
    for (let x = -SIZE / 2; x < SIZE / 2; x += 9) if (Math.abs(x) > FRONTAGE + 2) k.box('trim', x, 0.012, 0, 3.2, 0.01, 0.16, yellow)
    // The loop road's centre line, broken where the other roads cross it.
    for (let t = -LOOP + 6; t < LOOP - 4; t += 9) {
      if (Math.abs(t) < R + 2) continue
      for (const s of [-1, 1]) {
        k.box('trim', t, 0.012, s * LOOP, 3.2, 0.01, 0.16, yellow)
        k.box('trim', s * LOOP, 0.012, t, 0.16, 0.01, 3.2, yellow)
      }
    }
    // Zebra crossings on all four arms of the crossroads.
    for (let i = -3; i <= 3; i++) {
      for (const s of [-1, 1]) {
        k.box('trim', i * 1.2, 0.013, s * (R + 1.4), 0.6, 0.01, 2.4, white)
        k.box('trim', s * (R + 1.4), 0.013, i * 1.2, 2.4, 0.01, 0.6, white)
      }
    }
    // Angled bays in the diner, radio and motel lots.
    for (const lot of LOTS) {
      const along = lot.z1 - lot.z0 > lot.x1 - lot.x0
      if (!along) continue
      const x = lot.x0 < 0 ? lot.x0 + 0.3 : lot.x1 - 0.3
      for (let z = lot.z0 + 2; z < lot.z1 - 1; z += 2.8) k.box('trim', x - Math.sign(x) * 2.2, 0.012, z, 4.4, 0.01, 0.1, white)
    }
    return k.merged().get('trim')!
  }, [])
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.85} transparent opacity={0.82} />
    </mesh>
  )
}

/** Oil stains and tyre marks: proof the town was busy, once. */
function Stains() {
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const g = c.getContext('2d')!
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62)
    grad.addColorStop(0, 'rgba(18,14,10,0.75)')
    grad.addColorStop(0.6, 'rgba(25,20,14,0.35)')
    grad.addColorStop(1, 'rgba(25,20,14,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    return t
  }, [])
  const spots: [number, number, number][] = [
    [-11, -15, 1.4], [-10.5, -21, 1.1], [11, -18, 1.6], [12, -14, 1.2], [10.8, 22, 1.3], [11, 31, 1.5],
    [1.5, -40, 0.9], [-1.2, 12, 1.2], [2, 50, 0.8], [-10, 36, 1.1], [28, -16, 1.4],
  ]
  return (
    <group>
      {spots.map(([x, z, s], i) => (
        <mesh key={i} position={[x, 0.016, z]} rotation-x={-Math.PI / 2} scale={[s * 1.4, s, 1]}>
          <planeGeometry args={[1.6, 1.6]} />
          <meshBasicMaterial map={texture} transparent depthWrite={false} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}

export function Ground() {
  const dirt = useSurface('aerial_grass_rock', SIZE / 6)
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial {...dirt} color="#cdb994" />
      </mesh>
      {ROADS.map((road, i) => (
        <Patch key={i} rect={clip(road)} surface="asphalt_02" y={0.005 + i * 0.0004} />
      ))}
      {SPURS.map((spur, i) => (
        <Patch key={`s${i}`} rect={spur} surface="asphalt_02" y={0.0035} tint="#cfc8bb" />
      ))}
      {LOTS.map((lot, i) => (
        <Patch key={i} rect={lot} surface="concrete_floor_worn_001" y={0.008} tint="#d8d2c4" />
      ))}
      {ALLEYS.map((alley, i) => (
        <Patch key={i} rect={alley} surface="aerial_grass_rock" y={0.007} tint="#a89878" scale={3} />
      ))}
      <Sidewalks />
      <Paint />
      <Stains />
    </group>
  )
}
