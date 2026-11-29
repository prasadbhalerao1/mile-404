import { useMemo } from 'react'
import { CAMERA_OFFSET } from '../camera.ts'
import { Instanced } from '../Props.tsx'
import { signTexture } from '../signs.ts'
import { Sign } from '../Town.tsx'
import { Rubble } from './Rubble.tsx'
import { FRONTAGE, WATER_TOWER } from '../town.ts'

// The town as only back-door visitors see it: the set being dressed for the next guest.
// `[ROAD]` is the visitor's own road, already sanitised by src/lore/road.ts.

const TO_CAMERA = Math.atan2(CAMERA_OFFSET.x, CAMERA_OFFSET.z)
const MONO = '"Courier Prime", monospace'
const SLAB = '"Alfa Slab One", serif'

// The guests' cars, kept under tarps in rows east of the lot. One bay is still empty.
const EMPTY_BAY = { x: 72, z: -74 }
const TARPED = Array.from({ length: 12 }, (_, i) => ({ x: 72 + (i % 3) * 4.4, z: -74 + Math.floor(i / 3) * 6.2 }))
  .filter((spot) => spot.x !== EMPTY_BAY.x || spot.z !== EMPTY_BAY.z)
  .map((spot) => ({ id: 'covered_car', position: [spot.x, 0, spot.z] as [number, number, number], rotation: -Math.PI / 2 }))

/** Chalk on concrete: the bay is already marked with the visitor's road. */
function Chalk({ lines, x, z, rotation = 0 }: { lines: string[]; x: number; z: number; rotation?: number }) {
  const texture = useMemo(() => signTexture(lines, { background: 'rgba(0,0,0,0)', ink: '#ece8dc', font: MONO }), [lines])
  return (
    <mesh position={[x, 0.03, z]} rotation={[-Math.PI / 2, 0, rotation]}>
      <planeGeometry args={[6, 1.5]} />
      <meshBasicMaterial map={texture} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

export function BackDoor({ roadName }: { roadName: string }) {
  const tank = { x: WATER_TOWER.x + Math.sin(TO_CAMERA) * 3.66, z: WATER_TOWER.z + Math.cos(TO_CAMERA) * 3.66 }
  return (
    <group>
      <Rubble />
      <Instanced id="covered_car" items={TARPED} />
      <Chalk lines={[roadName]} x={EMPTY_BAY.x} z={EMPTY_BAY.z} rotation={TO_CAMERA} />
      {/* Bell's Diner has a special tonight. */}
      <Sign
        lines={["TODAY'S SPECIAL", roadName]}
        style={{ background: '#1f2a24', ink: '#efeadc', font: MONO, border: '#6b5a40' }}
        position={[-FRONTAGE + 0.9, 1.1, -12.5]}
        rotation={TO_CAMERA}
        size={[2.2, 1.1]}
        glow={0.5}
        always
      />
      {/* Fresh paint on the water tower, facing the road in. */}
      <Sign
        lines={['WELCOME', roadName]}
        style={{ background: '#b9c3c6', ink: '#1d2328', font: SLAB }}
        position={[tank.x, 16.4, tank.z]}
        rotation={TO_CAMERA}
        size={[5.6, 1.9]}
        glow={0.25}
        always
      />
    </group>
  )
}
