import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import type { Group } from 'three'
import { show, within } from '../../story/front/show.ts'
import { figureGeometry } from '../haunt/figures.ts'
import { carTelemetry } from '../telemetry.ts'
import { FILM_LAYER } from './layers.ts'

/**
 * People only the drive-in's film can see. They follow the car, on the film's own layer: one
 * standing right behind it when the screen goes black, and, on the way home, the driver at the
 * wheel and someone sitting in the back seat.
 */
export function FilmFigures() {
  const behind = useRef<Group>(null)
  const seats = useRef<Group>(null)

  useLayoutEffect(() => {
    for (const group of [behind.current, seats.current]) group?.traverse((o) => o.layers.set(FILM_LAYER))
  }, [])

  useFrame(() => {
    const { x, z, heading } = carTelemetry
    const fx = Math.sin(heading)
    const fz = Math.cos(heading)
    if (behind.current) {
      behind.current.visible = within(show.figureOnScreen)
      behind.current.position.set(x - fx * 3.4, 0, z - fz * 3.4)
      behind.current.rotation.y = heading
    }
    if (seats.current) {
      seats.current.visible = show.backSeat
      seats.current.position.set(x, 0, z)
      seats.current.rotation.y = heading
    }
  })

  return (
    <>
      <group ref={behind} visible={false}>
        <mesh geometry={figureGeometry('man')}>
          <meshBasicMaterial color="#000000" />
        </mesh>
      </group>
      {/* In the car's own frame: +z forward, +x the driver's side. */}
      <group ref={seats} visible={false}>
        <mesh geometry={figureGeometry('man')} position={[0.42, -0.55, 0.15]} scale={0.88}>
          <meshBasicMaterial color="#000000" />
        </mesh>
        <mesh geometry={figureGeometry('woman')} position={[-0.42, -0.4, -1.1]} scale={0.88}>
          <meshBasicMaterial color="#000000" />
        </mesh>
      </group>
    </>
  )
}
