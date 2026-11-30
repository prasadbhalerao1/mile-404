import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import { CanvasTexture, Object3D, SRGBColorSpace, type Group, type InstancedMesh, type Mesh } from 'three'
import { BARRICADE_LINES, stencilLines } from '../../lore/telegram.ts'
import { figureGeometry } from '../haunt/figures.ts'
import { Scan } from '../haunt/Wreckage.tsx'
import { Sign } from '../Town.tsx'
import { BARRICADE_X, END, INTERSTATE_X, STENCIL_Z, TURN_START, film } from './drive.ts'

const SANS = '"Overpass Variable", sans-serif'
const ASPHALT = '#222020'
const DIRT = '#2a241d'
const ROAD_WIDTH = 14
const DASH_GAP = 12
const INTERSTATE = { from: -50, to: 290 }

/**
 * Road paint: white letters on nothing, stretched along the lane the way real road markings are,
 * so a driver reads them in the headlights from a long way back.
 */
function stencil(text: string): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = 'rgba(236, 230, 214, 0.92)'
  g.font = `700 150px ${SANS}`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  const width = g.measureText(text).width
  g.save()
  g.translate(512, 128)
  g.scale(Math.min(1, 960 / width), 1)
  g.fillText(text, 0, 6)
  g.restore()
  // Worn paint: the asphalt shows through in specks.
  g.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 900; i++) g.fillRect(Math.random() * 1024, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 3)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/**
 * The road the film drives, outside the town: only there while the film plays. Interstate 40 at
 * night with the visitor's road painted on it, a turn onto a dirt road, and the barricade that
 * once closed it, already shoved to the verges: the car drives through the gap, never through
 * anything.
 */
export function FilmSet({ road }: { road: string }) {
  const root = useRef<Group>(null)
  const figure = useRef<Mesh>(null)
  const dashes = useRef<InstancedMesh>(null)
  const dashCount = Math.floor((INTERSTATE.to - INTERSTATE.from) / DASH_GAP)
  const length = INTERSTATE.to - INTERSTATE.from
  const paint = useMemo(() => stencilLines(road).map(stencil), [road])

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
        o.position.set(INTERSTATE_X, 0.012, INTERSTATE.from + i * DASH_GAP)
        o.rotation.x = -Math.PI / 2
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
      {/* The centre line: flat paint. */}
      <instancedMesh ref={dashes} args={[undefined, undefined, dashCount]} frustumCulled={false}>
        <planeGeometry args={[0.18, 4]} />
        <meshStandardMaterial color="#d8cfb0" roughness={0.8} />
      </instancedMesh>

      {/* The visitor's road, painted on the southbound lane: readable to the driver, top ahead. */}
      {paint.map((texture, i) => (
        <mesh key={i} position={[INTERSTATE_X + 0.2, 0.014, STENCIL_Z[i]!]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[ROAD_WIDTH - 3, 7]} />
          {/* Reflective road paint: it throws the headlights back, so it reads in the dark. */}
          <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#fff4dc" emissiveIntensity={0.55} transparent depthWrite={false} roughness={0.7} />
        </mesh>
      ))}

      {/* The turn onto the visitor's road, and the dirt road itself, back toward the lot. */}
      <mesh position={[TURN_START.x - 28, 0.006, TURN_START.z]} rotation-x={-Math.PI / 2} receiveShadow>
        <ringGeometry args={[24, 32, 32, 1, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#2b2722" roughness={1} />
      </mesh>
      <mesh position={[(END.x + TURN_START.x - 28) / 2, 0.006, END.z]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[TURN_START.x - 28 - END.x + 10, 8]} />
        <meshStandardMaterial color="#2b2722" roughness={1} />
      </mesh>

      {/* The barricade that closed the road in 1961: two concrete barriers shoved to the verges, and
          its sign face down in the dirt beside them. */}
      <Suspense fallback={null}>
        <Scan id="concrete_road_barrier" size={3.2} position={[BARRICADE_X + 0.6, 0, END.z - 6.4]} rotation={0.42} />
        <Scan id="concrete_road_barrier" size={3.2} position={[BARRICADE_X - 1.2, 0, END.z + 6.6]} rotation={-0.3} />
      </Suspense>
      <group position={[BARRICADE_X + 3.2, 0.12, END.z + 8.6]} rotation={[-1.32, 0.5, 0]}>
        <Sign lines={BARRICADE_LINES} style={{ background: '#d9d4c4', ink: '#a52d27', font: SANS }} position={[0, 0, 0]} size={[2.6, 1]} glow={0.1} always />
      </group>

      {/* The film's own townsperson: at the edge of the headlights, then at the window. */}
      <mesh ref={figure} geometry={figureGeometry('man')} visible={false} castShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
    </group>
  )
}
