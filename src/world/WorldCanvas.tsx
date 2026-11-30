import { DynamicResolution } from './DynamicResolution.tsx'
import { Environment, useEnvironment } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { ACESFilmicToneMapping, type DirectionalLight } from 'three'
import { WebGPURenderer } from 'three/webgpu'
import { Ambient } from './Ambient.tsx'
import { Billboards } from './Billboards.tsx'
import { Car } from './Car.tsx'
import { Cinematic } from './Cinematic.tsx'
import { Entrances } from './Entrances.tsx'
import { Graveyard } from './Graveyard.tsx'
import { Ground } from './Ground.tsx'
import { IntroCamera, type FilmShot } from './IntroCamera.tsx'
import { LoadingIsland } from './LoadingIsland.tsx'
import { Night, SUN_NAME } from './Night.tsx'
import { PhysicalProps } from './PhysicalProps.tsx'
import { DriveInput } from './input.ts'
import { Props } from './Props.tsx'
import { useQuality } from './quality.ts'
import { audio } from '../audio/engine.ts'
import { soundscape } from '../audio/soundscape.ts'
import { loadSimulation } from './simulation.ts'
import { carTelemetry } from './telemetry.ts'
import { teleport } from './teleport.ts'
import { Town } from './Town.tsx'
import { Arrived, Warmup } from './Warmup.tsx'
import { useCanRender, useRoadRehearsing } from './warmState.ts'
import { preloadModel, supportKtx2 } from './loadModel.ts'
import { Residents, type Haunt } from './haunt/Residents.tsx'
import { BackDoor, ForbiddenParking } from './haunt/BackDoor.tsx'
import { Scares } from './haunt/Scares.tsx'
import { Wreckage } from './haunt/Wreckage.tsx'
import { RoadOpening } from './film/RoadOpening.tsx'
import { Welcome } from './welcome/Welcome.tsx'
import { HALF_SIZE, type Stop } from './town.ts'
import { CAMERA_OFFSET, LOOK_HEIGHT } from './camera.ts'

const HDRI = '/assets/hdri/goegap_road.hdr'
// The HDR lights the town; from the overhead camera the sky itself is barely seen.
// Sun direction measured from the HDRI (about 11° above the horizon), so shadows agree with the sky.
const SUN: [number, number, number] = [81, 20, 54]
const HAZE = '#b8a47f'
const TOWN_PRELOADS = ['street_lamp_01', 'dead_tree_trunk', 'wild_rooibos_bush', 'covered_car', 'painted_wooden_bench', 'Barrel_01', 'wooden_crate_01']

function Lighting({ night, duration }: { night: boolean; duration: number }) {
  const { shadowMap } = useQuality()
  const sun = useRef<DirectionalLight>(null)
  // A new quality tier resizes the shadow map in place. Remounting the light instead would change
  // the scene's lights and recompile every lit material: a stall at exactly the wrong moment.
  useEffect(() => {
    const shadow = sun.current?.shadow
    if (!shadow || shadow.mapSize.x === shadowMap) return
    shadow.mapSize.set(shadowMap, shadowMap)
    shadow.map?.dispose()
    shadow.map = null
  }, [shadowMap])
  return (
    <>
      <directionalLight
        ref={sun}
        name={SUN_NAME}
        position={SUN}
        intensity={2.6}
        color="#ffdcae"
        castShadow
        shadow-mapSize={[shadowMap, shadowMap]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
        shadow-camera-far={300}
      />
      <fog attach="fog" args={[HAZE, 35, HALF_SIZE + 10]} />
      <Night night={night} duration={duration} />
    </>
  )
}

export interface WorldCanvasProps {
  readonly roadName: string
  readonly onStop: (stop: Stop | null) => void
  readonly onWrap: (count: number) => void
  readonly input: DriveInput
  /** Act III: the sun sets and the old road opens. */
  readonly night: boolean
  /** The homepage: mount the welcome's set pieces (the screen, the mast, the motel, the crowd). */
  readonly front: boolean
  /** Who is out in the streets (see haunt/Residents.tsx). */
  readonly haunt: Haunt
  readonly escalation: number
  /** A continued run: night is already here, not falling. */
  readonly instantNight?: boolean
  /** The 404 only: the broken path, and every broken road this browser has found. */
  readonly lostRoad?: string
  readonly roads?: readonly string[]
  /** The intro film's current shot, or null once the visitor is driving. */
  readonly film: FilmShot | null
  /** The film opens at night and rewinds into golden hour for the reveal. */
  readonly filmNight: boolean
  /** Where the car starts: the loading island is drawn around it. */
  readonly anchor: { x: number; z: number }
  /** Show the lamp-lit loading island (the gate before the film). */
  readonly island: boolean
  readonly opening: boolean
  readonly openingRunning: boolean
  readonly loadTown: boolean
}

export default function WorldCanvas({ roadName, onStop, onWrap, input, night, front, haunt, escalation, instantNight = false, lostRoad = '', roads = [], film, filmNight, anchor, island, opening, openingRunning, loadTown }: WorldCanvasProps) {
  // Night falls over 40 s in Act III; in the film it is instant, and the reveal rewinds in 5 s.
  const duration = film ? (filmNight ? 0.01 : 5) : instantNight && night ? 0.01 : night ? 40 : 4
  useEffect(() => {
    input.attach()
    return () => input.detach()
  }, [input])

  useEffect(() => {
    if (!loadTown) return
    useEnvironment.preload({ files: HDRI })
    for (const id of TOWN_PRELOADS) preloadModel(`/assets/models/${id}.glb`)
    void loadSimulation().catch(() => undefined)
  }, [loadTown])

  useEffect(() => {
    if (!import.meta.env.DEV) return
    Object.assign(window, { hollowMile: { teleport, telemetry: carTelemetry, simulation: loadSimulation, soundscape, audio } })
  }, [])

  const { dpr, tier } = useQuality()
  const canRender = useCanRender()
  const rehearsing = useRoadRehearsing()
  const camera = useMemo(() => ({ fov: 34, near: 0.1, far: 600, position: [12, 22, -104] as [number, number, number] }), [])
  const ruined = haunt === 'back'

  return (
    <Canvas
      // The opening can draw independently while the full town is downloading, and is rehearsed
      // under the gate before the film needs it.
      frameloop={(opening ? openingRunning || rehearsing : canRender) ? 'always' : 'never'}
      shadows={tier !== 'low' ? 'percentage' : false}
      dpr={Math.min(window.devicePixelRatio || 1, dpr)}
      camera={camera}
      gl={async (props) => {
        // The same node materials and post-processing run on either backend. WebGL2 is the default:
        // on Windows, WebGPU's shader compiler made the first load about three times slower (22 s
        // against 8 s, measured), and a smooth first minute matters more. `?webgpu` opts in.
        const forceWebGL = !new URLSearchParams(window.location.search).has('webgpu')
        const renderer = new WebGPURenderer({ ...(props as object), antialias: false, forceWebGL })
        renderer.toneMapping = ACESFilmicToneMapping
        renderer.toneMappingExposure = 0.9
        await renderer.init()
        supportKtx2(renderer)
        return renderer
      }}
      aria-hidden="true"
    >
        {opening ? (
          <Suspense fallback={null}><RoadOpening roadName={roadName} /></Suspense>
        ) : (
          <>
            <color attach="background" args={[HAZE]} />
            <Lighting night={night || filmNight} duration={duration} />
            <LoadingIsland at={anchor} visible={island} />
          </>
        )}
        <DynamicResolution />
        {import.meta.env.DEV && <DevProbe />}
        {(openingRunning || loadTown) && (
          <Suspense fallback={null}>
            <Ground ruined={ruined} />
            <Arrived part="ground" />
          </Suspense>
        )}
        {ruined && (
          <Suspense fallback={null}>
            <ForbiddenParking roadName={roadName} road={lostRoad} roads={roads} playing={film === null} />
          </Suspense>
        )}
        {loadTown && <Suspense fallback={null}>
          <group visible={!opening}>
            {!opening && <Environment files={HDRI} environmentIntensity={0.75} />}
            <Town roadName={roadName} ruined={ruined} />
            <Props />
            <Billboards />
            {haunt === 'back' && <Graveyard roadName={roadName} />}
            <Entrances night={false} />
            <Residents haunt={haunt} escalation={escalation} />
            {front && <Welcome />}
            <Ambient />
            {ruined && <BackDoor roadName={roadName} />}
            {haunt === 'back' && <Scares active={film === null} />}
            {haunt === 'back' && <Wreckage />}
          </group>
          <Arrived part="town" />
        </Suspense>}
        {!opening && loadTown && <Suspense fallback={null}>
          <PhysicalProps />
          <Car input={input} onStop={onStop} onWrap={onWrap} payphone={haunt === 'back'} cinematic={film !== null} />
          <Arrived part="car" />
        </Suspense>}
        {!opening && <Warmup />}
        {!opening && film === 'telegram' && <ParkedCamera at={anchor} />}
        {!opening && film && film !== 'telegram' && <IntroCamera shot={film} />}
        <Cinematic night={opening || night || filmNight} />
    </Canvas>
  )
}

/** Prime the exact driving view under the 404's black handoff, before input returns. */
function ParkedCamera({ at }: { at: { x: number; z: number } }) {
  const camera = useThree((state) => state.camera)
  useLayoutEffect(() => {
    camera.position.set(at.x + CAMERA_OFFSET.x, CAMERA_OFFSET.y, at.z + CAMERA_OFFSET.z)
    camera.lookAt(at.x, LOOK_HEIGHT, at.z)
    camera.updateMatrixWorld()
  }, [at, camera])
  return null
}

/** Development only: the scene, for inspecting from the browser console. */
function DevProbe() {
  const scene = useThree((state) => state.scene)
  useEffect(() => {
    Object.assign(window, { hollowScene: scene })
  }, [scene])
  return null
}
