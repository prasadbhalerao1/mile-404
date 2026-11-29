import { useProgress } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute, type Mesh, type MeshBasicMaterial, type PointLight } from 'three'

interface LoadingIslandProps {
  /** Where the car will be: the island is drawn around it. */
  readonly at: { x: number; z: number }
  readonly visible: boolean
}

const TICKS = 72
const RADIUS = 5.4

/** A radio dial laid flat on the asphalt: short ticks, every sixth one longer, in order from 12 o'clock. */
function dialGeometry(): BufferGeometry {
  const positions: number[] = []
  for (let i = 0; i < TICKS; i++) {
    const angle = Math.PI / 2 - (i / TICKS) * Math.PI * 2
    const long = i % 6 === 0
    const inner = RADIUS - (long ? 0.55 : 0.28)
    const half = long ? 0.045 : 0.028
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const [px, py] = [-s * half, c * half]
    const a = [c * inner + px, s * inner + py]
    const b = [c * inner - px, s * inner - py]
    const d = [c * RADIUS + px, s * RADIUS + py]
    const e = [c * RADIUS - px, s * RADIUS - py]
    for (const [x, y] of [a, b, d, b, e, d]) positions.push(x ?? 0, y ?? 0, 0)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  return geometry
}

/**
 * The first thing anyone sees, drawn with no downloaded assets at all: a single sodium street
 * lamp in the dark, a pool of light on the asphalt, and a radio dial on the ground whose ticks
 * light up as the town streams in. When it is ready the dial fades and the lamp steadies.
 */
export function LoadingIsland({ at, visible }: LoadingIslandProps) {
  const bulb = useRef<PointLight>(null)
  const stand = useRef<Mesh>(null)
  const ticks = useRef<Mesh>(null)
  const lit = useRef<MeshBasicMaterial>(null)
  const dim = useRef<MeshBasicMaterial>(null)
  const shown = useRef(0)
  const fade = useRef(1)
  const geometry = useMemo(() => dialGeometry(), [])
  const litGeometry = useMemo(() => geometry.clone(), [geometry])

  // Progress is read in the frame loop, not subscribed to: the scene never re-renders while the
  // town is still streaming in (which React would flag as an update during another render).
  useFrame(({ clock }, delta) => {
    const { progress } = useProgress.getState()
    const ready = progress >= 100
    const t = clock.elapsedTime
    // The displayed progress glides toward the real one, so the dial never jumps.
    shown.current += (progress - shown.current) * Math.min(1, delta * 4)
    const count = Math.round((shown.current / 100) * TICKS)
    litGeometry.setDrawRange(0, count * 6)
    if (ticks.current) ticks.current.visible = count > 0
    // The stand-in asphalt steps aside once the real road has arrived.
    if (stand.current) stand.current.visible = !ready
    if (ready && shown.current > 99) fade.current = Math.max(0, fade.current - delta / 1.4)
    if (lit.current) lit.current.opacity = 0.85 * fade.current
    if (dim.current) dim.current.opacity = 0.14 * fade.current
    if (bulb.current) {
      // Old sodium lamps hum and catch; once the town is ready it holds steady.
      const flicker = !ready && Math.sin(t * 37) * Math.sin(t * 13) > 0.92 ? 0.55 : 1
      bulb.current.intensity = visible ? 70 * flicker : 0
    }
  })

  // Hidden rather than removed: its lamp is a light, and the light count must never change.
  return (
    <group position={[at.x, 0, at.z]}>
      {/* The lamp's light stays in the scene at zero (a light in a hidden group would drop out of the
          light list and recompile every material). No shadow: a point shadow is six extra passes a frame. */}
      <pointLight ref={bulb} position={[3.4 - 1.25, 5.6, 2.6]} color="#ffae55" distance={16} decay={2} intensity={0} />
      <group visible={visible}>
      {/* Stand-in asphalt until the real road arrives. */}
      <mesh ref={stand} rotation-x={-Math.PI / 2} position-y={0.004} receiveShadow>
        <circleGeometry args={[9, 64]} />
        <meshStandardMaterial color="#2b2926" roughness={0.95} />
      </mesh>
      {/* Above kerb height, so the sidewalk never cuts through the dial. */}
      <group rotation-x={-Math.PI / 2} position-y={0.2}>
        <mesh geometry={geometry}>
          <meshBasicMaterial ref={dim} color="#ffcf96" transparent depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh ref={ticks} geometry={litGeometry} visible={false}>
          <meshBasicMaterial ref={lit} color="#ffb35c" transparent depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* The lamp post, beside where the car waits. */}
      <group position={[3.4, 0, 2.6]}>
        <mesh position-y={3} castShadow>
          <cylinderGeometry args={[0.07, 0.11, 6, 10]} />
          <meshStandardMaterial color="#26231f" roughness={0.6} metalness={0.5} />
        </mesh>
        <mesh position={[-0.6, 6, 0]} castShadow>
          <boxGeometry args={[1.4, 0.12, 0.12]} />
          <meshStandardMaterial color="#26231f" roughness={0.6} metalness={0.5} />
        </mesh>
        <mesh position={[-1.25, 5.82, 0]}>
          <sphereGeometry args={[0.2, 16, 12]} />
          <meshBasicMaterial color="#ffc06a" toneMapped={false} />
        </mesh>
      </group>
      </group>
    </group>
  )
}
