import { Environment } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useMemo } from 'react'
import { ACESFilmicToneMapping } from 'three'
import { WebGPURenderer } from 'three/webgpu'
import { Car } from './Car.tsx'
import { Cinematic } from './Cinematic.tsx'
import { Ground } from './Ground.tsx'
import { DriveInput } from './input.ts'
import { Props } from './Props.tsx'
import { Town } from './Town.tsx'
import { HALF_SIZE, type Stop } from './town.ts'

const HDRI = '/assets/hdri/goegap_road'
// The HDR lights the town; from the overhead camera the sky itself is barely seen.
// Sun direction measured from the HDRI (about 11° above the horizon), so shadows agree with the sky.
const SUN: [number, number, number] = [81, 20, 54]
const HAZE = '#b8a47f'

function Lighting() {
  return (
    <>
      <Environment files={`${HDRI}.hdr`} environmentIntensity={0.75} />
      <directionalLight
        position={SUN}
        intensity={2.6}
        color="#ffdcae"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
        shadow-camera-far={300}
      />
      <fog attach="fog" args={[HAZE, 35, HALF_SIZE + 10]} />
    </>
  )
}

export interface WorldCanvasProps {
  readonly roadName: string
  readonly onStop: (stop: Stop | null) => void
  readonly onWrap: (count: number) => void
  readonly input: DriveInput
}

export default function WorldCanvas({ roadName, onStop, onWrap, input }: WorldCanvasProps) {
  useEffect(() => {
    input.attach()
    return () => input.detach()
  }, [input])

  const camera = useMemo(() => ({ fov: 34, near: 0.1, far: 600, position: [12, 22, -104] as [number, number, number] }), [])

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={camera}
      gl={async (props) => {
        // WebGPU where available; three.js falls back to its WebGL2 backend on its own.
        const renderer = new WebGPURenderer({ ...(props as object), antialias: false })
        renderer.toneMapping = ACESFilmicToneMapping
        renderer.toneMappingExposure = 0.9
        await renderer.init()
        return renderer
      }}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <color attach="background" args={[HAZE]} />
        <Lighting />
        <Ground />
        <Town roadName={roadName} />
        <Props />
        <Car input={input} onStop={onStop} onWrap={onWrap} />
        <Cinematic />
      </Suspense>
    </Canvas>
  )
}
