import { useFrame } from '@react-three/fiber'
import { Clone } from '@react-three/drei'
import { preloadModel } from './loadModel.ts'
import { CAR_MODEL, useOpaqueCar } from './carModel.ts'
import { use, useMemo, useRef } from 'react'
import { Vector3, type Group, type SpotLight } from 'three'
import { soundscape } from '../audio/soundscape.ts'
import { voice } from '../audio/voice.ts'
import { CAMERA_OFFSET, LOOK_HEIGHT, shake } from './camera.ts'
import { HANDLING, stepCar, wrapIntoTown, type CarState } from './car.ts'
import type { DriveInput } from './input.ts'
import { STEP, yawOf } from './step.ts'
import { loadSimulation } from './simulation.ts'
import { carTelemetry } from './telemetry.ts'
import { emitWrap, teleportRequest } from './teleport.ts'
import { film, poseAt } from './film/drive.ts'
import { CAR_START, HALF_SIZE, stopAt, surfaceAt, type Stop, type SurfaceKind } from './town.ts'

const START: CarState = { ...CAR_START, heading: 0, speed: 0 }
/** The listener faces where the camera looks, so a sound on the left of the screen is on the left. */
const LISTEN = (() => {
  const length = Math.hypot(CAMERA_OFFSET.x, CAMERA_OFFSET.z)
  return { x: -CAMERA_OFFSET.x / length, z: -CAMERA_OFFSET.z / length }
})()
/** Impacts nudge the camera, unless the visitor asked for less motion. */
const SHAKE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1
/** Off the pavement the Cadillac wallows: lower top speed and a little shimmy. */
const OFF_ROAD_SPEED = HANDLING.maxSpeed * 0.62

interface CarProps {
  readonly input: DriveInput
  readonly onStop: (stop: Stop | null) => void
  readonly onWrap: (count: number) => void
  /** Once true, driving onto the old road ends the story. */
  /** The back door's payphone is a place the car can stop at. */
  readonly payphone: boolean
  /** While the intro film runs, the film owns the camera. */
  readonly cinematic: boolean
}

const raised = (s: SurfaceKind): boolean => s === 'sidewalk'

export function Car({ input, onStop, onWrap, payphone, cinematic }: CarProps) {
  const { physics } = use(loadSimulation())
  const rig = useRef<Group>(null)
  const body = useRef<Group>(null)
  const state = useRef({
    car: START,
    previous: START,
    accumulator: 0,
    lastStop: null as Stop | null,
    wraps: 0,
    snap: true,
    stuck: 0,
    surface: 'road' as SurfaceKind,
    // Suspension: a spring for heave, smoothed pitch and roll.
    heave: 0,
    heaveVelocity: 0,
    pitch: 0,
    roll: 0,
    placed: false,
    throttle: 0,
  })
  const scratch = useMemo(() => ({ desired: new Vector3(), lookAt: new Vector3() }), [])

  useFrame(({ camera, clock }, delta) => {
    const s = state.current
    if (!s.placed || teleportRequest.next) {
      const next = teleportRequest.next ?? s.car
      teleportRequest.next = null
      physics.place(next.x, next.z, next.heading)
      s.car = s.previous = { ...next, speed: 0 }
      s.snap = true
      s.placed = true
    }

    // During "The Telegram" the car follows the script, not the controls or the physics.
    if (film.active) {
      const pose = poseAt(film.t)
      physics.place(pose.x, pose.z, pose.heading)
      s.car = s.previous = pose
      s.accumulator = 0
      s.throttle = pose.speed > 1 ? 0.5 : 0
    }

    // Fixed-step simulation; the picture is interpolated between the last two steps.
    if (!film.active) s.accumulator = Math.min(s.accumulator + delta, STEP * 6)
    while (s.accumulator >= STEP) {
      s.accumulator -= STEP
      s.previous = s.car
      const controls = input.read()
      s.throttle = controls.throttle
      let wanted = stepCar(s.car, controls, STEP)
      const surface = surfaceAt(s.car.x, s.car.z)
      if ((surface === 'dirt' || surface === 'gravel') && Math.abs(wanted.speed) > OFF_ROAD_SPEED) {
        wanted = { ...wanted, speed: Math.sign(wanted.speed) * Math.max(OFF_ROAD_SPEED, Math.abs(wanted.speed) - 12 * STEP) }
      }
      if (raised(surface) !== raised(s.surface)) s.heaveVelocity += Math.min(1.6, Math.abs(s.car.speed) * 0.12)
      s.surface = surface

      physics.car.setLinvel({ x: Math.sin(wanted.heading) * wanted.speed, y: 0, z: Math.cos(wanted.heading) * wanted.speed }, true)
      physics.car.setAngvel({ x: 0, y: (wanted.heading - s.car.heading) / STEP, z: 0 }, true)
      let scrub = 1
      for (const impact of physics.step(clock.elapsedTime * 1000)) {
        voice.playEffect(`hit-${impact.sound}`, 0.25 + impact.strength * 0.6)
        // A cone costs the Cadillac nothing; a full barrel takes a real bite out of its speed.
        if (impact.carHitMass) scrub *= 1 - Math.min(0.45, (impact.carHitMass / 1600) * 2.2)
        shake.amount = Math.max(shake.amount, impact.strength * 0.25)
      }

      const p = physics.car.translation()
      // Rapier reports yaw in (-π, π]; unwrap it against the last heading so it never jumps a turn.
      const yaw = yawOf(physics.car.rotation()) - s.car.heading
      const heading = s.car.heading + Math.atan2(Math.sin(yaw), Math.cos(yaw))
      const v = physics.car.linvel()
      // What the car actually did: the arcade speed is scrubbed by whatever it ran into.
      const forward = v.x * Math.sin(heading) + v.z * Math.cos(heading)
      const lost = Math.abs(wanted.speed) - Math.abs(forward)
      let speed = Math.sign(forward) === Math.sign(wanted.speed) || Math.abs(forward) < 0.05 ? forward : 0
      speed *= scrub
      if (lost > 4 && Math.abs(wanted.speed) > 5) {
        // A real hit: bounce back a little, shake, and thud.
        speed = -Math.sign(wanted.speed) * lost * 0.18
        shake.amount = Math.max(shake.amount, Math.min(0.6, lost * 0.06))
        voice.playEffect('hit-wall', Math.min(1, 0.3 + lost * 0.06))
      }
      s.car = { x: p.x, z: p.z, heading, speed }

      // Pinned against something with the throttle down for a while: ease the car free.
      s.stuck = Math.abs(controls.throttle) > 0.5 && Math.abs(forward) < 0.4 ? s.stuck + STEP : 0
      if (s.stuck > 1.6) {
        s.stuck = 0
        const back = -Math.sign(controls.throttle) * 1.5
        physics.place(p.x + Math.sin(heading) * back, p.z + Math.cos(heading) * back, heading + 0.25)
        s.car = { x: p.x + Math.sin(heading) * back, z: p.z + Math.cos(heading) * back, heading: heading + 0.25, speed: 0 }
      }

      const { car: wrapped, wrapped: didWrap } = wrapIntoTown(s.car, HALF_SIZE)
      if (didWrap) {
        // Carry the camera, the last step and everything else that follows the car across by the
        // same offset, so the drawn car keeps moving through the seam and the view never jumps.
        const dx = wrapped.x - s.car.x
        const dz = wrapped.z - s.car.z
        camera.position.x += dx
        camera.position.z += dz
        physics.car.setTranslation({ x: wrapped.x, y: p.y, z: wrapped.z }, true)
        s.car = wrapped
        s.previous = { ...s.previous, x: s.previous.x + dx, z: s.previous.z + dz }
        emitWrap(dx, dz)
        s.wraps += 1
        onWrap(s.wraps)
      }

      // Suspension: squat under throttle, dive under braking, lean into turns.
      const accel = (s.car.speed - s.previous.speed) / STEP
      s.pitch += (-accel * 0.006 - s.pitch) * 0.15
      s.roll += (((s.car.heading - s.previous.heading) / STEP) * s.car.speed * 0.012 - s.roll) * 0.15
      s.heaveVelocity += (-s.heave * 180 - s.heaveVelocity * 12) * STEP
      s.heave += s.heaveVelocity * STEP
      if ((surface === 'dirt' || surface === 'gravel') && Math.abs(s.car.speed) > 2) s.heaveVelocity += (Math.random() - 0.5) * 0.35
    }

    const a = s.accumulator / STEP
    const x = s.previous.x + (s.car.x - s.previous.x) * a
    const z = s.previous.z + (s.car.z - s.previous.z) * a
    const heading = s.previous.heading + (s.car.heading - s.previous.heading) * a

    const stop = Math.abs(s.car.speed) < 1 ? stopAt(s.car.x, s.car.z, payphone) : null
    if (stop !== s.lastStop) {
      s.lastStop = stop
      onStop(stop)
    }

    carTelemetry.x = x
    carTelemetry.z = z
    carTelemetry.heading = heading
    soundscape.update({ x, z, speed: s.car.speed, throttle: s.throttle, surface: s.surface }, LISTEN)
    if (rig.current) {
      rig.current.position.set(x, 0, z)
      rig.current.rotation.y = heading
    }
    if (body.current) {
      body.current.position.y = s.heave
      body.current.rotation.set(s.pitch, 0, s.roll)
    }

    // Overhead camera at a fixed three-quarter angle, like a diorama. It never rotates with
    // the car, so the town always reads the same way; it only eases along behind it.
    if (cinematic) {
      // The film hands the camera over already in place; from here it only eases, never snaps.
      s.snap = false
      return
    }
    const { desired, lookAt } = scratch
    desired.set(x + CAMERA_OFFSET.x, CAMERA_OFFSET.y, z + CAMERA_OFFSET.z)
    camera.position.lerp(desired, s.snap ? 1 : 1 - Math.exp(-Math.min(delta, 0.05) * 3))
    s.snap = false
    lookAt.set(camera.position.x - CAMERA_OFFSET.x, LOOK_HEIGHT, camera.position.z - CAMERA_OFFSET.z)
    camera.lookAt(lookAt)
    if (shake.amount > 0.002) {
      camera.position.x += (Math.random() - 0.5) * shake.amount * SHAKE
      camera.position.y += (Math.random() - 0.5) * shake.amount * SHAKE
      shake.amount *= Math.exp(-delta * 9)
    }
  })

  return (
    <group ref={rig}>
      <group ref={body}>
        <CarBody />
        <Lamps />
      </group>
      <Headlights />
    </group>
  )
}

/**
 * The dusty 1953 Cadillac 75 (ROH3D, CC BY). Its one material shipped as alpha-blended, which
 * let the cabin draw through the bodywork; it is drawn opaque, with the glass cut out by alpha.
 */
function CarBody() {
  const car = useOpaqueCar()
  return <Clone object={car} position={[0.09, 0, 0.24]} castShadow receiveShadow />
}

/** Lenses that glow: headlamps warm, tail lamps red. */
function Lamps() {
  return (
    <group>
      {[-0.66, 0.66].map((x) => (
        <mesh key={`h${x}`} position={[x, 0.86, 2.78]}>
          <circleGeometry args={[0.13, 16]} />
          <meshBasicMaterial color="#fff1c8" toneMapped={false} />
        </mesh>
      ))}
      {[-0.7, 0.7].map((x) => (
        <mesh key={`t${x}`} position={[x, 0.95, -3.02]} rotation-y={Math.PI}>
          <circleGeometry args={[0.07, 12]} />
          <meshBasicMaterial color="#ff2a1a" toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

/** Real headlight beams: barely visible at golden hour, essential once night falls. */
function Headlights() {
  const left = useRef<SpotLight>(null)
  const right = useRef<SpotLight>(null)
  const target = useRef<Group>(null)
  useFrame(() => {
    if (target.current && left.current && right.current) {
      left.current.target = target.current
      right.current.target = target.current
      // The film kills and flickers the lights on cue; otherwise they burn steady.
      left.current.intensity = right.current.intensity = 60 * film.headlights
    }
  })
  return (
    <>
      <group ref={target} position={[0, 0, 14]} />
      {[-0.62, 0.62].map((x, index) => (
        <spotLight
          key={x}
          ref={index === 0 ? left : right}
          position={[x, 0.9, 2.5]}
          angle={0.5}
          penumbra={0.6}
          distance={40}
          intensity={60}
          color="#ffe4b0"
        />
      ))}
    </>
  )
}

preloadModel(CAR_MODEL)
