import { useFrame } from '@react-three/fiber'
import { roadOpening } from '../warmState.ts'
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

function RoadReady() {
  // All critical assets have resolved. Keep the renderer under the telegram until the first
  // actual render has also returned, so the cue does not race shader compilation.
  useFrame(() => {
    if (!roadOpening.ready) roadOpening.arrive()
  }, 2)
  return null
}
