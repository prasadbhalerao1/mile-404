import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { TELEGRAM_TIMES as T } from '../../lore/telegram.ts'
import { roadOpening } from '../warmState.ts'
import { END, film } from './drive.ts'
import { FilmCamera } from './FilmCamera.tsx'
import { FilmCar } from './FilmCar.tsx'
import { FilmSet } from './FilmSet.tsx'
import { roadBackdrop, roadSky } from './roadSky.ts'

export function RoadOpening({ roadName }: { roadName: string }) {
  return (
    <>
      <primitive attach="environment" object={roadSky()} />
      <hemisphereLight args={['#8ca5c5', '#634737', 0.64]} />
      <directionalLight position={[65, 25, -35]} intensity={0.8} color="#bacde7" />
      <directionalLight position={[-4, 2, 1]} intensity={0.54} color="#e3b784" />
      <fog attach="fog" args={['#172432', 24, 123]} />
      <primitive attach="background" object={roadBackdrop()} />
      <FilmSet road={roadName} />
      <FilmCar />
      <FilmCamera />
      <RoadReady />
    </>
  )
}

// The film's shots, drawn once each under the gate (the telegram covers the canvas): every material,
// light and shadow the film will show is compiled before the visitor presses Receive.
const REHEARSAL = [T.drive, T.drive + 7, T.drive + 13, T.drive + 20, T.window]
const WINDOW_FIGURE = { x: END.x, z: END.z + 1.7, yaw: Math.PI }

function RoadReady() {
  const frame = useRef(-1)
  // Everything has loaded (this mounts last in its Suspense boundary): start drawing the shots. The
  // canvas is paused under the gate, so the rehearsal switches its frames on.
  useEffect(() => {
    if (roadOpening.ready || film.active) return
    film.rehearsal = true
    film.active = true
    film.headlights = 1
    roadOpening.rehearse(true)
  }, [])
  useFrame(() => {
    if (roadOpening.ready) return
    // The real film is already running (the visitor pressed Receive first): its first frame counts.
    if (film.active && !film.rehearsal) {
      roadOpening.rehearse(false)
      roadOpening.arrive()
      return
    }
    frame.current++
    if (frame.current < REHEARSAL.length) {
      const t = REHEARSAL[frame.current]!
      film.startedAt = performance.now() - t * 1000
      film.figure = t === T.window ? WINDOW_FIGURE : null
      return
    }
    // Every shot has been drawn once. Put the set away unless the film took over meanwhile.
    if (film.rehearsal) {
      film.rehearsal = false
      film.active = false
      film.figure = null
    }
    roadOpening.rehearse(false)
    roadOpening.arrive()
  }, -1)
  return null
}
