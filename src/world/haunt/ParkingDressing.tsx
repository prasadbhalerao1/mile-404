import { useMemo } from 'react'
import { AdditiveBlending, CanvasTexture, SRGBColorSpace } from 'three'
import { LOT_NOTICE } from '../../lore/telegram.ts'
import { Instanced } from '../Props.tsx'
import { Sign } from '../Town.tsx'
import { lightPool } from '../lightPool.ts'
import { Scan } from './Wreckage.tsx'

const BAY = { x0: 68.5, x1: 86, z0: -77, z1: -51 }
const SCRUB = [
  [67, -72.1, 0.8], [70, -69.4, 0.6], [68.7, -65.8, 1.0], [66.4, -67.7, 0.65],
  [82.4, -61.7, 0.55], [74.2, -56.4, 0.7], [70.3, -55.2, 0.85], [85.1, -56, 0.85],
  [64.1, -63.3, 1.05], [78.6, -52.7, 0.75], [88.2, -64.1, 0.8],
].map(([x, z, scale], i) => ({ id: 'wild_rooibos_bush', position: [x, 0, z] as [number, number, number], rotation: i * 1.37, scale }))

function chippedPaint(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 1152
  const ctx = canvas.getContext('2d')!
  // Stalls were laid out years before the weeds and the cars. Let the paint disappear in places.
  for (let i = 0; i < 5; i++) {
    const y = 37 + i * 266
    ctx.fillStyle = i % 2 ? 'rgba(181,159,112,0.26)' : 'rgba(213,190,139,0.32)'
    ctx.fillRect(35, y, 607 - i * 19, 6)
  }
  let seed = 1961
  const rand = (): number => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 850; i++) {
    const line = Math.floor(rand() * 5)
    ctx.fillRect(rand() * 680, 35 + line * 266 + rand() * 9, 1 + rand() * 14, 1 + rand() * 6)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  return map
}

/** The same weathered lot is visible from both the film camera and the driver's seat. */
export function ParkingDressing() {
  const bays = useMemo(() => chippedPaint(), [])
  return (
    <group>
      <mesh position={[(BAY.x0 + BAY.x1) / 2, 0.013, (BAY.z0 + BAY.z1) / 2]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[BAY.x1 - BAY.x0, BAY.z1 - BAY.z0]} />
        <meshStandardMaterial map={bays} transparent depthWrite={false} roughness={0.91} />
      </mesh>
      <Instanced id="wild_rooibos_bush" items={SCRUB} />
      <Scan id="tyre_heap" position={[85.3, 0, -55.1]} size={2.35} rotation={0.6} />
      <Scan id="dead_tree_trunk" position={[67.3, 0, -59.2]} size={4.2} rotation={-0.53} />
      <Scan id="rubble_tiles" position={[69.2, 0, -66.1]} size={1.6} rotation={0.85} />
      <Scan id="concrete_road_barrier" position={[68.5, 0, -68.3]} size={2.9} rotation={2.35} />
      <Sign
        lines={[...LOT_NOTICE]}
        style={{ background: '#b8abaa', ink: '#292826', border: '#766044', font: '"Overpass Variable", sans-serif' }}
        position={[68.75, 0.76, -68.55]}
        rotation={2.35}
        size={[2.65, 0.86]}
      />
      <pointLight position={[73, 3.5, -69.4]} color="#ebb06d" intensity={16} distance={21} decay={2} />
      <mesh position={[73, 0.018, -69.4]} rotation-x={-Math.PI / 2} renderOrder={1}>
        <planeGeometry args={[15, 13]} />
        <meshBasicMaterial map={lightPool()} color="#dc9d56" transparent opacity={0.1} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  )
}
