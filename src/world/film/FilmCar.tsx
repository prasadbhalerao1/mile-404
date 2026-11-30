import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'
import { soundscape } from '../../audio/soundscape.ts'
import { CadillacBody, CadillacLights } from '../Cadillac.tsx'
import { carTelemetry } from '../telemetry.ts'
import { END, film, poseAt } from './drive.ts'

export function FilmCar() {
  const rig = useRef<Group>(null)
  useFrame(() => {
    if (!rig.current) return
    const { x, z, heading, speed } = film.active ? poseAt(film.t) : { ...END, speed: 0 }
    rig.current.position.set(x, 0, z)
    rig.current.rotation.y = heading
    if (!film.active) return
    Object.assign(carTelemetry, { x, z, heading })
    soundscape.update({ x, z, speed, throttle: speed > 1 ? 0.5 : 0, surface: 'road' }, { x: Math.sin(heading), z: Math.cos(heading) })
  })
  return <group ref={rig}><CadillacBody /><CadillacLights /></group>
}
