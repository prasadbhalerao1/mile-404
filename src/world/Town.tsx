import { useMemo } from 'react'
import { DoubleSide } from 'three'
import { signTexture, type SignStyle } from './signs.ts'
import { useSurface, type SurfaceId } from './materials.ts'

interface SignProps {
  readonly lines: readonly string[]
  readonly style: SignStyle
  readonly position: [number, number, number]
  readonly rotation?: number
  readonly size: [number, number]
  /** Neon and lightbox signs glow a little at golden hour. */
  readonly glow?: number
}

export function Sign({ lines, style, position, rotation = 0, size, glow = 0 }: SignProps) {
  const texture = useMemo(() => signTexture(lines, style), [lines, style])
  return (
    <mesh position={position} rotation-y={rotation} castShadow>
      <planeGeometry args={size} />
      <meshStandardMaterial
        map={texture}
        emissiveMap={glow ? texture : null}
        emissive={glow ? '#ffffff' : '#000000'}
        emissiveIntensity={glow}
        roughness={0.55}
        side={DoubleSide}
      />
    </mesh>
  )
}

interface BlockProps {
  readonly surface: SurfaceId
  readonly position: [number, number, number]
  readonly size: [number, number, number]
  readonly tint?: string
}

/** A wall volume dressed in a scanned surface, tiled to real-world scale (about 2.5 m per tile). */
function Block({ surface, position, size, tint }: BlockProps) {
  const [w, h, d] = size
  const maps = useSurface(surface, Math.max(w, d) / 2.5, h / 2.5)
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial {...maps} color={tint ?? '#ffffff'} />
    </mesh>
  )
}

function Roof({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#5b5148" roughness={0.9} />
    </mesh>
  )
}

/** A lit window strip. Interiors read as warm and occupied, which nobody is. */
function Windows({ position, size, rotation = 0 }: { position: [number, number, number]; size: [number, number]; rotation?: number }) {
  return (
    <mesh position={position} rotation-y={rotation}>
      <planeGeometry args={size} />
      <meshStandardMaterial color="#3d3326" emissive="#ffc77a" emissiveIntensity={0.55} roughness={0.08} metalness={0.3} />
    </mesh>
  )
}

const CREAM: SignStyle = { background: '#f1e9d6', ink: '#a52d27', font: '"Alfa Slab One", serif', border: '#a52d27' }

function Diner() {
  // Faces Main Street (+x). Centre x -15, z -18, 16 m long, 10 m deep.
  return (
    <group position={[-15, 0, -18]}>
      <Block surface="white_stucco" position={[0, 2.4, 0]} size={[10, 4.8, 16]} tint="#e9e4da" />
      <Roof position={[0.4, 4.95, 0]} size={[11.4, 0.3, 17]} />
      {/* Polished chrome band and lit window strip along the street front */}
      <mesh position={[5.02, 3.4, 0]}>
        <boxGeometry args={[0.06, 0.32, 15.6]} />
        <meshStandardMaterial color="#d9d9d9" metalness={1} roughness={0.12} />
      </mesh>
      <Windows position={[5.03, 2.1, 0]} size={[14.6, 1.8]} rotation={Math.PI / 2} />
      <Sign
        lines={["BELL'S DINER", 'OPEN 24 HOURS']}
        style={{ background: '#a52d27', ink: '#f1e9d6', font: '"Yellowtail", cursive', border: '#f1e9d6' }}
        position={[5.6, 6.4, 0]}
        rotation={Math.PI / 2}
        size={[9, 2.3]}
        glow={0.25}
      />
    </group>
  )
}

function Motel() {
  // Faces Main Street (-x). A long single-storey block with numbered doors.
  const doors = [401, 402, 403, 404, 405, 406]
  return (
    <group position={[18, 0, 16]}>
      <Block surface="white_stucco" position={[0, 2.1, 0]} size={[10, 4.2, 30]} tint="#efe3c6" />
      <Roof position={[-0.6, 4.35, 0]} size={[11.6, 0.3, 30.8]} />
      {doors.map((number, index) => {
        const z = -12.5 + index * 5
        return (
          <group key={number} position={[-5.02, 0, z]}>
            <mesh position={[0, 1.1, 0]} rotation-y={-Math.PI / 2}>
              <planeGeometry args={[1.05, 2.2]} />
              <meshStandardMaterial color={number === 404 ? '#7a2a24' : '#2f5d4a'} roughness={0.5} />
            </mesh>
            <Sign
              lines={[String(number)]}
              style={{ background: '#e9dfc6', ink: '#2b2926', font: '"Overpass Variable", sans-serif' }}
              position={[-0.01, 2.45, 0]}
              rotation={-Math.PI / 2}
              size={[0.5, 0.22]}
            />
            <Windows position={[-0.01, 1.5, 1.7]} size={[1.6, 1]} rotation={-Math.PI / 2} />
          </group>
        )
      })}
      <Sign
        lines={['MILEPOST MOTEL', 'VACANCY']}
        style={{ background: '#2f5d4a', ink: '#f1e9d6', font: '"Alfa Slab One", serif', border: '#d7a94a' }}
        position={[-7.5, 6.2, -14]}
        rotation={-Math.PI / 2}
        size={[7, 2.6]}
        glow={0.3}
      />
      <mesh position={[-7.5, 2.5, -14]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 5, 10]} />
        <meshStandardMaterial color="#8a8a86" metalness={0.8} roughness={0.35} />
      </mesh>
    </group>
  )
}

function RadioStation() {
  const mast = []
  for (let i = 0; i < 14; i++) {
    mast.push(
      <mesh key={i} position={[0, 7 + i * 1.6, 0]} rotation-y={(i % 2) * (Math.PI / 4)}>
        <torusGeometry args={[0.55 - i * 0.02, 0.03, 4, 4]} />
        <meshStandardMaterial color={i % 2 ? '#a52d27' : '#e8e0cf'} metalness={0.6} roughness={0.4} />
      </mesh>,
    )
  }
  return (
    <group position={[-16, 0, 34]}>
      <Block surface="red_brick" position={[0, 3, 0]} size={[10, 6, 10]} />
      <Roof position={[0.3, 6.15, 0]} size={[10.8, 0.3, 10.8]} />
      <Windows position={[5.03, 2.4, -2]} size={[3, 1.4]} rotation={Math.PI / 2} />
      <Sign lines={['WHM', '40.4']} style={CREAM} position={[5.08, 4.6, 2]} rotation={Math.PI / 2} size={[3.6, 1.8]} />
      <group position={[-2, 0, -2]}>
        {[0, 1, 2].map((leg) => (
          <mesh key={leg} position={[Math.cos((leg * 2 * Math.PI) / 3) * 0.45, 17, Math.sin((leg * 2 * Math.PI) / 3) * 0.45]} castShadow>
            <cylinderGeometry args={[0.05, 0.07, 22, 6]} />
            <meshStandardMaterial color="#b8b2a6" metalness={0.8} roughness={0.4} />
          </mesh>
        ))}
        {mast}
        <mesh position={[0, 28.3, 0]}>
          <sphereGeometry args={[0.22, 12, 12]} />
          <meshStandardMaterial color="#ff4a3a" emissive="#ff2a1a" emissiveIntensity={2.5} />
        </mesh>
      </group>
    </group>
  )
}

function GasStation() {
  return (
    <group position={[16, 0, -38]}>
      <Block surface="white_stucco" position={[3, 2, 0]} size={[6, 4, 8]} tint="#f2eee4" />
      <Roof position={[3, 4.15, 0]} size={[6.6, 0.3, 8.6]} />
      <Block surface="corrugated_iron" position={[-3.5, 4.6, 0]} size={[7, 0.25, 9]} tint="#d8d2c4" />
      {[-3, 3].map((z) => (
        <mesh key={z} position={[-6, 2.3, z]} castShadow>
          <boxGeometry args={[0.25, 4.6, 0.25]} />
          <meshStandardMaterial color="#e8e0cf" roughness={0.6} />
        </mesh>
      ))}
      <Sign
        lines={["BELL'S SERVICE", 'REGULAR 31¢ · ETHYL 34¢']}
        style={{ background: '#e8e0cf', ink: '#a52d27', font: '"Alfa Slab One", serif', border: '#2b2926' }}
        position={[-7.2, 5.6, 0]}
        rotation={-Math.PI / 2}
        size={[6, 1.6]}
      />
    </group>
  )
}

function TourismBureau() {
  return (
    <group position={[-15, 0, -52]}>
      <Block surface="white_stucco" position={[0, 2.75, 0]} size={[9, 5.5, 11]} tint="#e4d6b8" />
      <Roof position={[0.4, 5.65, 0]} size={[10, 0.3, 12]} />
      <Windows position={[4.53, 2.2, 0]} size={[6, 1.6]} rotation={Math.PI / 2} />
      <Sign
        lines={['HOLLOW MILE', 'TOURISM BUREAU']}
        style={CREAM}
        position={[4.6, 4.6, 0]}
        rotation={Math.PI / 2}
        size={[6, 1.5]}
      />
    </group>
  )
}

export function Town({ roadName }: { roadName: string }) {
  return (
    <group>
      <Diner />
      <Motel />
      <RadioStation />
      <GasStation />
      <TourismBureau />
      <Sign
        lines={['WELCOME TO HOLLOW MILE', 'POP. 1,214']}
        style={{ ...CREAM, ink: '#2b2926' }}
        position={[7.6, 3.2, -72]}
        rotation={Math.PI}
        size={[8, 3]}
      />
      <Sign
        lines={['STOP AT HOLLOW MILE', "YOU'RE ALREADY HERE"]}
        style={{ background: '#d7a94a', ink: '#2b2926', font: '"Alfa Slab One", serif', border: '#2b2926' }}
        position={[-14, 7, 64]}
        rotation={0}
        size={[12, 4]}
      />
      <Sign
        lines={[roadName, 'NEXT TURN']}
        style={{ background: '#2f5d4a', ink: '#f1e9d6', font: '"Overpass Variable", sans-serif', border: '#f1e9d6' }}
        position={[-7.6, 4, -84]}
        rotation={Math.PI}
        size={[9, 2.4]}
      />
    </group>
  )
}
