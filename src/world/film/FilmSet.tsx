import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Object3D, type Group, type InstancedMesh, type Mesh } from 'three'
import { BARRICADE_LINES, MILE_MARKERS, signLines } from '../../lore/telegram.ts'
import { figureGeometry } from '../haunt/figures.ts'
import { Sign } from '../Town.tsx'
import { BARRICADE_X, END, INTERSTATE_X, MARKER_Z, SIGN_Z, film } from './drive.ts'

const SANS = '"Overpass Variable", sans-serif'
const HIGHWAY = { background: '#1e5537', ink: '#f2efe6', font: SANS, border: '#f2efe6' }
const ASPHALT = '#222020'
const DIRT = '#2a241d'
const ROAD_WIDTH = 14
const DASH_GAP = 12
const INTERSTATE = { from: -50, to: 290 }

/** The road the film drives, outside the town: only there while the film plays. */
export function FilmSet({ road }: { road: string }) {
  const root = useRef<Group>(null)
  const figure = useRef<Mesh>(null)
  const dashes = useRef<InstancedMesh>(null)
  const dashCount = Math.floor((INTERSTATE.to - INTERSTATE.from) / DASH_GAP)
  const length = INTERSTATE.to - INTERSTATE.from
  const sign = useMemo(() => signLines(road), [road])

  useFrame(() => {
    if (root.current) root.current.visible = film.active
    const f = film.figure
    if (figure.current) {
      figure.current.visible = film.active && f !== null
      if (f) {
        figure.current.position.set(f.x, 0, f.z)
        figure.current.rotation.y = f.yaw
      }
    }
    if (dashes.current && !dashes.current.userData.placed) {
      const o = new Object3D()
      for (let i = 0; i < dashCount; i++) {
        o.position.set(INTERSTATE_X, 0.02, INTERSTATE.from + i * DASH_GAP)
        o.updateMatrix()
        dashes.current.setMatrixAt(i, o.matrix)
      }
      dashes.current.instanceMatrix.needsUpdate = true
      dashes.current.userData.placed = true
    }
  })

  return (
    <group ref={root} visible={false}>
      {/* Desert either side of the road, out to where the fog takes it. */}
      <mesh position={[INTERSTATE_X - 20, -0.02, 110]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[150, 420]} />
        <meshStandardMaterial color={DIRT} roughness={1} />
      </mesh>
      <mesh position={[INTERSTATE_X, 0.005, (INTERSTATE.from + INTERSTATE.to) / 2]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[ROAD_WIDTH, length]} />
        <meshStandardMaterial color={ASPHALT} roughness={0.9} />
      </mesh>
      <instancedMesh ref={dashes} args={[undefined, undefined, dashCount]} frustumCulled={false}>
        <boxGeometry args={[0.18, 0.02, 4]} />
        <meshStandardMaterial color="#d8cfb0" roughness={0.8} />
      </instancedMesh>

      {/* The turn onto the visitor's road, and the road itself, back toward the lot. */}
      <mesh position={[INTERSTATE_X - 28, 0.006, END.z + 28]} rotation-x={-Math.PI / 2} receiveShadow>
        <ringGeometry args={[24, 32, 32, 1, 0, Math.PI / 2]} />
        <meshStandardMaterial color={ASPHALT} roughness={0.9} />
      </mesh>
      <mesh position={[(END.x + INTERSTATE_X - 28) / 2, 0.006, END.z]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[INTERSTATE_X - 28 - END.x + 10, 8]} />
        <meshStandardMaterial color="#2b2722" roughness={1} />
      </mesh>

      {MARKER_Z.map((z, i) => (
        <group key={z} position={[INTERSTATE_X + ROAD_WIDTH / 2 + 1.4, 0, z]}>
          <mesh position-y={0.8}>
            <boxGeometry args={[0.08, 1.6, 0.08]} />
            <meshStandardMaterial color="#9aa3a6" />
          </mesh>
          <Sign lines={[MILE_MARKERS[i]!]} style={HIGHWAY} position={[0, 1.75, 0]} size={[0.7, 0.55]} glow={0.2} always />
        </group>
      ))}

      {/* The gantry over Interstate 40, with the visitor's own road on it. */}
      <group position={[INTERSTATE_X, 0, SIGN_Z]}>
        {[-ROAD_WIDTH / 2 - 1, ROAD_WIDTH / 2 + 1].map((x) => (
          <mesh key={x} position={[x, 3.6, 0]} castShadow>
            <boxGeometry args={[0.35, 7.2, 0.35]} />
            <meshStandardMaterial color="#7d878a" metalness={0.4} roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 7, 0]} castShadow>
          <boxGeometry args={[ROAD_WIDTH + 2.6, 0.3, 0.3]} />
          <meshStandardMaterial color="#7d878a" metalness={0.4} roughness={0.6} />
        </mesh>
        <Sign lines={sign} style={HIGHWAY} position={[2.4, 5.6, 0.2]} size={[8.4, 2.4]} glow={0.45} always />
      </group>

      {/* The barricade across the back way into Mile 404. The car goes through it. */}
      <group position={[BARRICADE_X, 0, END.z]} rotation-y={Math.PI / 2}>
        {[-1.2, 0, 1.2].map((y, i) => (
          <mesh key={y} position={[0, 0.55 + i * 0.42, 0]} castShadow>
            <boxGeometry args={[8, 0.26, 0.06]} />
            <meshStandardMaterial color={i % 2 ? '#a52d27' : '#d9d4c4'} roughness={0.9} />
          </mesh>
        ))}
        {[-3.4, 3.4].map((x) => (
          <mesh key={x} position={[x, 0.7, 0]} castShadow>
            <boxGeometry args={[0.14, 1.4, 0.5]} />
            <meshStandardMaterial color="#5a4632" roughness={1} />
          </mesh>
        ))}
        <Sign lines={BARRICADE_LINES} style={{ background: '#d9d4c4', ink: '#a52d27', font: SANS }} position={[0, 2.15, 0.05]} size={[2.6, 1]} glow={0.15} always />
      </group>

      {/* The film's own townsperson: at the edge of the headlights, then at the window. */}
      <mesh ref={figure} geometry={figureGeometry('man')} visible={false} castShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
    </group>
  )
}
