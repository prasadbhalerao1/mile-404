import { useMemo } from 'react'
import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace } from 'three'
import { ROAD_GRAFFITI, WALL_GRAFFITI } from '../../lore/scares.ts'
import { CAMERA_OFFSET } from '../camera.ts'
import { BUILDINGS, FORBIDDEN, WATER_TOWER, type Building } from '../town.ts'

// Spray paint across the ruined town. Most of it is on the road, where the camera looks; some on
// the walls. It is barely there in the dark and comes up in the headlights.

const TO_CAMERA = Math.atan2(CAMERA_OFFSET.x, CAMERA_OFFSET.z)
const BONE = '#e6dfcc'
const RUST = '#c0503a'

function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** One word sprayed by hand: rough edges, overspray, a few drips. */
function spray(text: string, color: string, seed: number): MeshStandardMaterial {
  const random = seeded(seed)
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = text.length > 12 ? 160 : 256
  const g = canvas.getContext('2d')!
  const size = Math.min(canvas.height * 0.8, (canvas.width / Math.max(3, text.length)) * 1.7)
  g.font = `700 ${size}px "Caveat Variable", "Caveat", cursive`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const x = canvas.width / 2
  const y = canvas.height / 2
  // Overspray: a soft halo of the same paint.
  g.shadowColor = color
  g.shadowBlur = size * 0.12
  g.fillStyle = color
  g.globalAlpha = 0.9
  g.fillText(text, x, y)
  // A second, slightly offset pass: the can went over it twice.
  g.shadowBlur = 0
  g.globalAlpha = 0.5
  g.fillText(text, x + size * 0.02, y - size * 0.015)
  // Drips from the bottom of the letters.
  g.globalAlpha = 0.75
  g.strokeStyle = color
  const width = g.measureText(text).width
  for (let i = 0; i < Math.max(3, text.length); i++) {
    const dx = x - width / 2 + random() * width
    const top = y + size * 0.22
    g.lineWidth = 2 + random() * 4
    g.beginPath()
    g.moveTo(dx, top)
    g.lineTo(dx + (random() - 0.5) * 3, top + size * (0.15 + random() * 0.45))
    g.stroke()
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 8
  return new MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    roughness: 0.95,
    // Faint on its own; the headlights and lamps bring it up.
    emissive: color,
    emissiveMap: map,
    emissiveIntensity: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
}

interface Mark {
  readonly text: string
  readonly color: string
  readonly x: number
  readonly z: number
  /** Width on the ground, metres; height follows the canvas. */
  readonly width: number
  readonly turn?: number
}

const ROAD: readonly Mark[] = [
  { text: ROAD_GRAFFITI.big, color: BONE, x: 0, z: -46, width: 15 },
  { text: ROAD_GRAFFITI.roadIn, color: RUST, x: 0.5, z: -24, width: 7 },
  { text: ROAD_GRAFFITI.crossroads, color: BONE, x: 0, z: 2, width: 8.5, turn: -0.08 },
  { text: ROAD_GRAFFITI.motel, color: RUST, x: 0.8, z: 30, width: 12, turn: 0.05 },
  { text: ROAD_GRAFFITI.north, color: BONE, x: 0, z: 62, width: 7.5 },
  { text: ROAD_GRAFFITI.tower, color: RUST, x: WATER_TOWER.x + 2, z: WATER_TOWER.z + 5, width: 5 },
  { text: ROAD_GRAFFITI.big, color: RUST, x: FORBIDDEN.x - 6, z: FORBIDDEN.z + 10, width: 5, turn: 0.3 },
]

/** Where a word goes on a building: its street wall, at head height, just proud of it. */
function onWall(b: Building, along: number): { x: number; y: number; z: number; ry: number } {
  const cz = b.z0 + (b.z1 - b.z0) * along
  const cx = b.x0 + (b.x1 - b.x0) * along
  switch (b.faces) {
    case 'east':
      return { x: b.x1 + 0.15, y: 2.1, z: cz, ry: Math.PI / 2 }
    case 'west':
      return { x: b.x0 - 0.15, y: 2.1, z: cz, ry: -Math.PI / 2 }
    case 'north':
      return { x: cx, y: 2.1, z: b.z1 + 0.15, ry: 0 }
    case 'south':
      return { x: cx, y: 2.1, z: b.z0 - 0.15, ry: Math.PI }
  }
}

export function Graffiti() {
  const road = useMemo(
    () =>
      ROAD.map((mark, i) => {
        const material = spray(mark.text, mark.color, 404 + i)
        const canvas = material.map!.image as HTMLCanvasElement
        return { ...mark, material, aspect: canvas.height / canvas.width }
      }),
    [],
  )
  const walls = useMemo(() => {
    const random = seeded(1717)
    return BUILDINGS.map((b, i) => {
      const text = WALL_GRAFFITI[i % WALL_GRAFFITI.length]!
      return { key: b.id, text, at: onWall(b, 0.25 + random() * 0.5), material: spray(text, random() < 0.5 ? RUST : BONE, 900 + i) }
    })
  }, [])

  return (
    <group>
      {road.map((mark, i) => {
        const { aspect } = mark
        return (
          <mesh key={i} position={[mark.x, 0.035, mark.z]} rotation={[-Math.PI / 2, 0, TO_CAMERA + (mark.turn ?? 0)]} material={mark.material} receiveShadow>
            <planeGeometry args={[mark.width, mark.width * aspect]} />
          </mesh>
        )
      })}
      {walls.map(({ key, text, at, material }) => (
        <mesh key={key} position={[at.x, at.y, at.z]} rotation-y={at.ry} material={material}>
          <planeGeometry args={[Math.min(5, 1.1 + text.length * 0.42), text.length > 12 ? 0.75 : 1.2]} />
        </mesh>
      ))}
    </group>
  )
}
