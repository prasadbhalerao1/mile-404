import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

interface Poster {
  readonly title: string
  readonly line: string
  readonly sky: [string, string]
  readonly ground: string
}

const POSTERS: Poster[] = [
  { title: 'Visit Hollow Mile', line: "You'll never want to leave.", sky: ['#f3c98a', '#d99a5c'], ground: '#8e4a30' },
  { title: "Bell's Diner", line: 'Your table is always ready.', sky: ['#c2463d', '#7e2520'], ground: '#4a1512' },
  { title: 'Milepost Motel', line: 'We have a room for everyone.', sky: ['#3d7a62', '#1f4537'], ground: '#142d24' },
  { title: 'Sign the Register', line: 'Everybody does.', sky: ['#d9a84c', '#9a6a26'], ground: '#5a3c14' },
]

/** Paint a 1958 screen-print travel poster: gradient sky, sun, mesa, slab title, script tagline, halftone. */
function paintPoster(poster: Poster): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')
  const { width: w, height: h } = canvas

  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, poster.sky[0])
  sky.addColorStop(1, poster.sky[1])
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)

  const sun = ctx.createRadialGradient(w * 0.78, h * 0.32, 10, w * 0.78, h * 0.32, 120)
  sun.addColorStop(0, 'rgba(255,244,214,0.95)')
  sun.addColorStop(0.6, 'rgba(247,213,138,0.6)')
  sun.addColorStop(1, 'rgba(247,213,138,0)')
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = poster.ground
  ctx.beginPath()
  ctx.moveTo(0, h * 0.78)
  for (const [x, y] of [[0.14, 0.6], [0.3, 0.62], [0.4, 0.5], [0.58, 0.52], [0.66, 0.66], [0.82, 0.64], [0.9, 0.56], [1, 0.6]]) {
    ctx.lineTo(w * x!, h * y!)
  }
  ctx.lineTo(w, h)
  ctx.lineTo(0, h)
  ctx.fill()

  // Halftone dots over everything, like cheap 1950s printing.
  ctx.fillStyle = 'rgba(43,41,38,0.13)'
  for (let y = 0; y < h; y += 7) for (let x = (y / 7) % 2 ? 3 : 0; x < w; x += 7) ctx.fillRect(x, y, 2, 2)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#a52d27'
  ctx.font = '86px "Alfa Slab One", serif'
  ctx.fillText(poster.title, 54, 214)
  ctx.fillStyle = '#f6ead0'
  ctx.fillText(poster.title, 48, 208)
  ctx.font = '54px "Yellowtail", cursive'
  ctx.fillText(poster.line, 52, 300)

  ctx.strokeStyle = '#f6ead0'
  ctx.lineWidth = 14
  ctx.strokeRect(7, 7, w - 14, h - 14)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

interface BillboardProps {
  readonly poster: Poster
  readonly position: [number, number, number]
  readonly rotation: number
}

function Billboard({ poster, position, rotation }: BillboardProps) {
  const texture = useMemo(() => paintPoster(poster), [poster])
  return (
    <group position={position} rotation-y={rotation}>
      {[-3.2, 3.2].map((x) => (
        <mesh key={x} position={[x, 3, 0.15]} castShadow>
          <boxGeometry args={[0.22, 6, 0.22]} />
          <meshStandardMaterial color="#4e3d2c" roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[0, 4.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.4, 4.4, 0.18]} />
        <meshStandardMaterial color="#3c3026" roughness={0.9} />
      </mesh>
      <mesh position={[0, 4.6, -0.1]}>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial map={texture} roughness={0.75} />
      </mesh>
    </group>
  )
}

/** Tourism posters on the roadside, all facing traffic on Main Street. */
export function Billboards() {
  return (
    <group>
      <Billboard poster={POSTERS[0]!} position={[-11, 0, -66]} rotation={Math.PI * 0.85} />
      <Billboard poster={POSTERS[1]!} position={[11, 0, -48]} rotation={Math.PI * 1.15} />
      <Billboard poster={POSTERS[2]!} position={[-11, 0, -2]} rotation={Math.PI * 0.85} />
      <Billboard poster={POSTERS[3]!} position={[11, 0, 50]} rotation={Math.PI * 1.15} />
    </group>
  )
}
