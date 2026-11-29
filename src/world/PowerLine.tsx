import { useMemo } from 'react'
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import { HALF_SIZE } from './town.ts'

const SPACING = 30
const POLE_HEIGHT = 9
const ARM_Y = POLE_HEIGHT - 0.6
const WIRE_OFFSETS = [-1.1, 0, 1.1]
const SAG = 0.9

/** A wire hanging between two insulators: a catenary approximated by a parabola. */
function wireGeometry(from: Vector3, to: Vector3): TubeGeometry {
  const points: Vector3[] = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    const point = new Vector3().lerpVectors(from, to, t)
    point.y -= SAG * 4 * t * (1 - t)
    points.push(point)
  }
  return new TubeGeometry(new CatmullRomCurve3(points), 24, 0.018, 4, false)
}

export function PowerLine({ x = 24 }: { x?: number }) {
  const poles = useMemo(() => {
    const zs: number[] = []
    for (let z = -HALF_SIZE - SPACING; z <= HALF_SIZE + SPACING; z += SPACING) zs.push(z)
    return zs
  }, [])

  const wires = useMemo(
    () =>
      poles.slice(1).flatMap((z, index) =>
        WIRE_OFFSETS.map((offset) =>
          wireGeometry(new Vector3(x + offset, ARM_Y + 0.25, poles[index]!), new Vector3(x + offset, ARM_Y + 0.25, z)),
        ),
      ),
    [poles, x],
  )

  return (
    <group>
      {poles.map((z) => (
        <group key={z} position={[x, 0, z]}>
          <mesh position-y={POLE_HEIGHT / 2} castShadow>
            <cylinderGeometry args={[0.13, 0.17, POLE_HEIGHT, 10]} />
            <meshStandardMaterial color="#5a4632" roughness={0.95} />
          </mesh>
          <mesh position-y={ARM_Y} castShadow>
            <boxGeometry args={[2.8, 0.14, 0.14]} />
            <meshStandardMaterial color="#4e3d2c" roughness={0.95} />
          </mesh>
          {WIRE_OFFSETS.map((offset) => (
            <mesh key={offset} position={[offset, ARM_Y + 0.15, 0]}>
              <cylinderGeometry args={[0.05, 0.07, 0.2, 8]} />
              {/* Green glass insulators, as on period lines */}
              <meshPhysicalMaterial color="#7fa89a" roughness={0.1} transmission={0.4} thickness={0.1} />
            </mesh>
          ))}
        </group>
      ))}
      {wires.map((geometry, index) => (
        <mesh key={index} geometry={geometry}>
          <meshStandardMaterial color="#1f1d1b" roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}
