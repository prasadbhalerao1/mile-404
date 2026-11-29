import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Object3D, type Group, type InstancedMesh } from 'three'
import { show } from '../../story/front/show.ts'
import { figureGeometry, type FigureKind } from '../haunt/figures.ts'
import { Sign } from '../Town.tsx'
import { CAR_START } from '../town.ts'
import { FILM_LAYER } from './layers.ts'

// The 1961 crowd on the road in, just past the town entrance, facing the car as it comes home. In the drive-in's home movie
// they are there; in the town they are not, until the visitor comes home and finds them waiting.

const KINDS: FigureKind[] = ['man', 'woman', 'child', 'man', 'woman']
const ROWS = 6
const PER_ROW = 9

function seeded(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** Positions for the crowd, in rows across the road and pavements, all facing the road in. */
function places(): { kind: FigureKind; x: number; z: number; yaw: number }[] {
  const random = seeded(1961)
  const out: { kind: FigureKind; x: number; z: number; yaw: number }[] = []
  for (let row = 0; row < ROWS; row++) {
    for (let i = 0; i < PER_ROW; i++) {
      const x = -9 + i * 2.2 + (random() - 0.5) * 0.9
      const z = CAR_START.z - 7 - row * 2.4 + (random() - 0.5) * 0.8
      out.push({ kind: KINDS[Math.floor(random() * KINDS.length)]!, x, z, yaw: (random() - 0.5) * 0.15 })
    }
  }
  return out
}

export function Crowd() {
  const crowd = useMemo(() => places(), [])
  const meshes = useRef<Partial<Record<FigureKind, InstancedMesh | null>>>({})
  const board = useRef<Group>(null)
  const placed = useRef(false)
  const visibleToGame = useRef<boolean | null>(null)

  useFrame(() => {
    if (!placed.current && meshes.current.man && meshes.current.woman && meshes.current.child) {
      const o = new Object3D()
      const counts: Record<FigureKind, number> = { man: 0, woman: 0, child: 0 }
      for (const p of crowd) {
        o.position.set(p.x, 0, p.z)
        o.rotation.set(0, p.yaw, 0)
        o.updateMatrix()
        meshes.current[p.kind]!.setMatrixAt(counts[p.kind]++, o.matrix)
      }
      for (const kind of Object.keys(counts) as FigureKind[]) {
        const mesh = meshes.current[kind]!
        mesh.count = counts[kind]
        mesh.instanceMatrix.needsUpdate = true
      }
      placed.current = true
    }
    // Only the film sees them, until the ceremony; then everyone does.
    if (visibleToGame.current !== show.crowd) {
      visibleToGame.current = show.crowd
      for (const mesh of Object.values(meshes.current)) {
        if (!mesh) continue
        mesh.layers.set(FILM_LAYER)
        if (show.crowd) mesh.layers.enable(0)
      }
    }
    if (board.current) board.current.visible = show.population > 1214
  })

  return (
    <group>
      {(['man', 'woman', 'child'] as const).map((kind) => (
        <instancedMesh
          key={kind}
          ref={(mesh) => {
            meshes.current[kind] = mesh
          }}
          args={[figureGeometry(kind), undefined, ROWS * PER_ROW]}
          frustumCulled={false}
        >
          {/* Nearly black, but lit: the headlights and the lamps find them. */}
          <meshStandardMaterial color="#1c1a18" roughness={0.9} />
        </instancedMesh>
      ))}
      {/* The population board, updated: one more resident. */}
      <group ref={board} visible={false}>
        <Sign
          lines={['WELCOME HOME TO HOLLOW MILE', 'POP. 1,215 · YOU ARE HOME']}
          style={{ background: '#f2ead6', ink: '#a52d27', font: '"Alfa Slab One", serif', border: '#a52d27' }}
          position={[7.8, 3.2, -66.12]}
          rotation={Math.PI}
          size={[8, 3]}
          glow={0.9}
          always
        />
      </group>
    </group>
  )
}
