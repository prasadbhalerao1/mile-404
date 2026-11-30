import { useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import { CanvasTexture, Object3D, SRGBColorSpace, type Group, type InstancedMesh, type Mesh } from 'three'
import { BARRICADE_LINES, stencilLines } from '../../lore/telegram.ts'
import { figureGeometry } from '../haunt/figures.ts'
import { Scan } from '../haunt/Wreckage.tsx'
import { Sign } from '../Town.tsx'
import { ScannedSurface } from '../ScannedSurface.tsx'
import { useSurface } from '../materials.ts'
import { Instanced } from '../Props.tsx'
import { BARRICADE_X, END, INTERSTATE_X, STENCIL_Z, TURN_START, film } from './drive.ts'

const SANS = '"Overpass Variable", sans-serif'
const ROAD_WIDTH = 14
const DASH_GAP = 12
const INTERSTATE = { from: -50, to: 290 }
const INTERSTATE_SURFACE = { x0: INTERSTATE_X - ROAD_WIDTH / 2, x1: INTERSTATE_X + ROAD_WIDTH / 2, z0: INTERSTATE.from, z1: INTERSTATE.to }
const VERGES = { x0: 102, x1: 211, z0: -105, z1: 322 }
const BACK_ROAD = { x0: END.x - 5, x1: TURN_START.x - 28, z0: END.z - 4, z1: END.z + 4 }
const SCRUB = [
  [138, 255], [165, 243], [132, 226], [161, 212], [140, 201], [164, 177], [136, 152],
  [169, 130], [141, 104], [162, 78], [134, 52], [164, 12], [138, -22], [161, -31],
].map(([x, z], i) => ({ id: 'wild_rooibos_bush', position: [x, 0, z] as [number, number, number], rotation: i * 1.73, scale: 0.55 + (i % 4) * 0.18 }))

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
  const track = useSurface('aerial_grass_rock', 5)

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
      <ScannedSurface rect={VERGES} surface="aerial_grass_rock" y={-0.02} tint="#8e7865" scale={12} />
      <ScannedSurface rect={INTERSTATE_SURFACE} surface="asphalt_02" y={0.005} tint="#aca7a3" scale={8} />
      {[-1, 1].map((side) => (
        <mesh key={side} position={[INTERSTATE_X + side * 5.8, 0.009, (INTERSTATE.from + INTERSTATE.to) / 2]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.12, length]} />
          <meshStandardMaterial color="#bbb29e" roughness={0.88} />
        </mesh>
      ))}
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
        <meshStandardMaterial {...track} color="#ad9680" roughness={0.98} />
      </mesh>
      <ScannedSurface rect={BACK_ROAD} surface="aerial_grass_rock" y={0.006} tint="#ad9680" scale={5} />

      {/* The barricade that closed the road in 1961: two concrete barriers shoved to the verges, and
          its sign face down in the dirt beside them. */}
      <Suspense fallback={null}>
        <Scan id="concrete_road_barrier" size={3.2} position={[BARRICADE_X + 0.6, 0, END.z - 6.4]} rotation={0.42} />
        <Scan id="concrete_road_barrier" size={3.2} position={[BARRICADE_X - 1.2, 0, END.z + 6.6]} rotation={-0.3} />
      </Suspense>
      <Suspense fallback={null}>
        <Instanced id="wild_rooibos_bush" items={SCRUB} />
        <Scan id="dead_tree_trunk" size={4.3} position={[137, 0, 221]} rotation={1.41} />
        <Scan id="dead_tree_trunk" size={3.7} position={[165, 0, 51]} rotation={-0.78} />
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
