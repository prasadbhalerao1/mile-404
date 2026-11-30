import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AdditiveBlending, PerspectiveCamera, RenderTarget, Vector3, type Group, type Mesh } from 'three'
import { dot, float, texture, uniform, vec3 } from 'three/tsl'
import { MeshBasicNodeMaterial, type WebGPURenderer } from 'three/webgpu'
import { show, within } from '../../story/front/show.ts'
import { useOpaqueCar } from '../carModel.ts'
import { figureGeometry } from '../haunt/figures.ts'
import { carTelemetry } from '../telemetry.ts'
import { DRIVE_IN } from '../town.ts'
import { FILM_LAYER } from './layers.ts'

// The Starlight Drive-In's screen, and the film on it. The film is the town itself, filmed live
// by a second camera and printed in flickering sepia: first a 1961 crowd on Main Street that only
// the film can see, then the visitor's own Cadillac, then whatever is standing behind it.

const SCREEN = { x: DRIVE_IN.x - 12.15, y: 6.5, z: DRIVE_IN.z, w: 16, h: 8.4 }
const PORT = new Vector3(-52.35, 2.3, DRIVE_IN.z)
/** The film runs at about 18 frames a second, like the projector it comes from. */
const FILM_INTERVAL = 1 / 18
// One screen in town, so its shader's inputs live here, outside React.
const uniforms = { on: uniform(0), flicker: uniform(1), exposure: uniform(2.2) }

// Between the rows of speaker posts, never two in the same row.
const PARKED = [
  { x: -67.5, z: 20.4 },
  { x: -57.5, z: 25.2 },
  { x: -67.5, z: 34.8 },
  { x: -57.5, z: 39.6 },
] as const

export function Screen() {
  const { gl, scene } = useThree()
  const renderer = gl as unknown as WebGPURenderer
  const target = useMemo(() => new RenderTarget(512, 270), [])
  const camera = useMemo(() => {
    const c = new PerspectiveCamera(42, 16 / 8.4, 0.1, 300)
    c.layers.enable(FILM_LAYER)
    return c
  }, [])
  const material = useMemo(() => {
    const m = new MeshBasicNodeMaterial({ toneMapped: false })
    const sample = texture(target.texture)
    const lum = dot(sample.rgb, vec3(0.299, 0.587, 0.114)).mul(uniforms.exposure)
    // Sepia, a projector's flicker, and black when the projector is off.
    m.colorNode = vec3(lum.mul(1.08), lum.mul(0.94), lum.mul(0.74)).mul(uniforms.flicker).mul(uniforms.on).add(float(0.012))
    return m
  }, [target])
  useEffect(() => () => target.dispose(), [target])

  const beam = useRef<Mesh>(null)
  const surface = useRef<Mesh>(null)
  const cars = useRef<Group>(null)
  const elapsed = useRef(0)
  const scratch = useMemo(() => ({ at: new Vector3(), up: new Vector3(0, 1, 0) }), [])

  useFrame(({ clock }, delta) => {
    const now = performance.now()
    const t = clock.elapsedTime
    const running = show.projector === 'running'
    const figure = within(show.figureOnScreen, now)
    const live = running && now >= show.liveAt
    const showing = running || figure || show.backSeat

    uniforms.on.value = showing ? 1 : 0
    uniforms.flicker.value = 0.82 + Math.sin(t * 47) * 0.05 + Math.random() * 0.12

    // The beam: only while the projector runs, sweeping a little across the lot.
    if (beam.current) {
      beam.current.visible = running
      beam.current.rotation.y = Math.sin(t * 0.35) * 0.09
    }
    // Shapes in the parked cars, there only while the beam is passing over them.
    if (cars.current) {
      const sweep = Math.sin(t * 0.35) * 0.09
      cars.current.children.forEach((car, i) => {
        const spot = PARKED[i]!
        // The beam points down -x and swings toward +z as it turns; so does each car's bearing.
        const bearing = Math.atan2(spot.z - PORT.z, PORT.x - spot.x)
        const lit = running && Math.abs(bearing - sweep) < 0.08
        const shape = car.getObjectByName('shape')
        if (shape) shape.visible = lit
      })
    }

    if (!showing) return
    elapsed.current += delta
    if (elapsed.current < FILM_INTERVAL) return
    elapsed.current = 0

    // Where the film's camera is, depending on what the film is showing.
    const { at, up } = scratch
    const h = carTelemetry.heading
    const fx = Math.sin(h)
    const fz = Math.cos(h)
    if (show.backSeat) {
      // From the back window, looking forward past the driver.
      camera.position.set(carTelemetry.x - fx * 2.6, 1.55, carTelemetry.z - fz * 2.6)
      at.set(carTelemetry.x + fx * 6, 1.1, carTelemetry.z + fz * 6)
    } else if (figure || live) {
      // Behind the car, low, as a follower would see it.
      camera.position.set(carTelemetry.x - fx * 11, 2.2, carTelemetry.z - fz * 11)
      at.set(carTelemetry.x, 1, carTelemetry.z)
    } else {
      // The home movie: a slow pan along Main Street, where the 1961 crowd stands.
      const pan = Math.sin(t * 0.08)
      camera.position.set(10 + pan * 4, 4.2, -70)
      at.set(pan * 3, 1.6, -98)
    }
    camera.up.copy(up)
    camera.lookAt(at)
    camera.updateMatrixWorld()
    // The screen can't be in its own picture: a texture read while it is being drawn into is a
    // feedback loop (garbage or flicker on some GPUs).
    if (surface.current) surface.current.visible = false
    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(previous)
    if (surface.current) surface.current.visible = true
  })

  return (
    <group>
      <mesh ref={surface} position={[SCREEN.x, SCREEN.y, SCREEN.z]} rotation-y={Math.PI / 2} material={material}>
        <planeGeometry args={[SCREEN.w, SCREEN.h]} />
      </mesh>
      {/* The beam from the booth's port to the screen: a long faint cone of dust and light. */}
      <group position={PORT.toArray()}>
        {/* The cone's tip is at the port, its mouth on the screen, tilted up to the screen's centre. */}
        <mesh ref={beam} rotation={[0, 0, -Math.PI / 2 - Math.atan2(SCREEN.y - PORT.y, PORT.x - SCREEN.x)]} position={[-(PORT.x - SCREEN.x) / 2, (SCREEN.y - PORT.y) / 2, 0]} visible={false}>
          <coneGeometry args={[4.6, PORT.x - SCREEN.x, 32, 1, true]} />
          {/* Front faces only, and faint: the glow pass would turn anything stronger into a solid cone. */}
          <meshBasicMaterial color="#fff2cc" transparent opacity={0.018} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
      <group ref={cars}>
        {PARKED.map((spot) => (
          <ParkedCar key={`${spot.x},${spot.z}`} x={spot.x} z={spot.z} />
        ))}
      </group>
    </group>
  )
}

/** A car parked facing the screen, driver's door open, and someone in it only the beam can show. */
function ParkedCar({ x, z }: { x: number; z: number }) {
  const car = useOpaqueCar()
  const clone = useMemo(() => car.clone(), [car])
  return (
    <group position={[x, 0, z]} rotation-y={-Math.PI / 2}>
      <primitive object={clone} position={[0.09, 0, 0.24]} />
      <mesh name="shape" geometry={figureGeometry('man')} position={[0.35, -0.55, 0.2]} scale={0.9} visible={false}>
        <meshBasicMaterial color="#000000" />
      </mesh>
    </group>
  )
}
