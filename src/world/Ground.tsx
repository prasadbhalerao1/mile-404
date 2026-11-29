import { HALF_SIZE, ROAD_WIDTH } from './town.ts'
import { useSurface } from './materials.ts'

const SIZE = HALF_SIZE * 2 + 80
const SIDEWALK = 3
const CURB_HEIGHT = 0.14

function Sidewalk({ side }: { side: -1 | 1 }) {
  const concrete = useSurface('concrete_floor_worn_001', 1, SIZE / 3)
  const x = side * (ROAD_WIDTH / 2 + SIDEWALK / 2)
  return (
    <mesh position={[x, CURB_HEIGHT / 2, 0]} receiveShadow castShadow>
      <boxGeometry args={[SIDEWALK, CURB_HEIGHT, SIZE]} />
      <meshStandardMaterial {...concrete} />
    </mesh>
  )
}

function LaneDashes() {
  const dashes = []
  for (let z = -SIZE / 2; z < SIZE / 2; z += 9) {
    dashes.push(
      <mesh key={z} position={[0, 0.012, z]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[0.16, 3.2]} />
        {/* Faded yellow centre line, as on 1950s US highways */}
        <meshStandardMaterial color="#c9a548" roughness={0.8} transparent opacity={0.78} />
      </mesh>,
    )
  }
  return <group>{dashes}</group>
}

function ParkingLot({ x, z, width, depth }: { x: number; z: number; width: number; depth: number }) {
  const concrete = useSurface('concrete_floor_worn_001', width / 4, depth / 4)
  return (
    <mesh position={[x, 0.008, z]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial {...concrete} color="#d8d2c4" />
    </mesh>
  )
}

export function Ground() {
  const dirt = useSurface('aerial_grass_rock', SIZE / 6)
  const asphalt = useSurface('asphalt_02', ROAD_WIDTH / 4, SIZE / 4)
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial {...dirt} color="#cdb994" />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.005} receiveShadow>
        <planeGeometry args={[ROAD_WIDTH, SIZE]} />
        <meshStandardMaterial {...asphalt} />
      </mesh>
      <LaneDashes />
      <Sidewalk side={-1} />
      <Sidewalk side={1} />
      <ParkingLot x={-11} z={-18} width={6} depth={18} />
      <ParkingLot x={10} z={16} width={4} depth={32} />
      <ParkingLot x={11} z={-38} width={6} depth={16} />
    </group>
  )
}
