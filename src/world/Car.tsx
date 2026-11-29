import { useFrame } from '@react-three/fiber'
import { Clone, useGLTF } from '@react-three/drei'
import { useRef } from 'react'
import { Vector3, type Group, type SpotLight } from 'three'
import { stepCar, wrapIntoTown, type CarState } from './car.ts'
import { CAMERA_OFFSET, LOOK_HEIGHT } from './camera.ts'
import { carTelemetry } from './telemetry.ts'
import { teleportRequest } from './teleport.ts'
import type { DriveInput } from './input.ts'
import { CAR_START, HALF_SIZE, OLD_RAMP, resolveCollisions, stopAt, type Stop } from './town.ts'

const CAR_RADIUS = 1.6
const CAR_MODEL = '/assets/models/hero_car.glb'
const START: CarState = { ...CAR_START, heading: 0, speed: 0 }

interface CarProps {
  readonly input: DriveInput
  readonly onStop: (stop: Stop | null) => void
  readonly onWrap: (count: number) => void
  /** Once true, driving onto the old road ends the story. */
  readonly rampOpen: boolean
  readonly onExit: () => void
  /** While the intro film runs, the film owns the camera. */
  readonly cinematic: boolean
}

export function Car({ input, onStop, onWrap, rampOpen, onExit, cinematic }: CarProps) {
  const exited = useRef(false)
  const rig = useRef<Group>(null)
  const car = useRef<CarState>(START)
  const lastStop = useRef<Stop | null>(null)
  const wraps = useRef(0)
  const snap = useRef(true)
  const scratch = useRef({ desired: new Vector3(), lookAt: new Vector3() })

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 1 / 20)
    if (teleportRequest.next) {
      car.current = teleportRequest.next
      teleportRequest.next = null
      snap.current = true
    }
    let next = stepCar(car.current, input.read(), dt)
    const position = { x: next.x, z: next.z }
    if (resolveCollisions(position, CAR_RADIUS)) next = { ...next, ...position, speed: next.speed * 0.4 }

    const { car: wrappedCar, wrapped } = wrapIntoTown(next, HALF_SIZE)
    if (wrapped) {
      // Carry the camera across by the same offset as the car, so the view never jumps.
      camera.position.x += wrappedCar.x - next.x
      camera.position.z += wrappedCar.z - next.z
      wraps.current += 1
      onWrap(wraps.current)
    }
    car.current = wrappedCar

    const stop = Math.abs(wrappedCar.speed) < 1 ? stopAt(wrappedCar.x, wrappedCar.z) : null
    if (stop !== lastStop.current) {
      lastStop.current = stop
      onStop(stop)
    }

    if (rampOpen && !exited.current && Math.hypot(wrappedCar.x - OLD_RAMP.x, wrappedCar.z - OLD_RAMP.z) < OLD_RAMP.radius) {
      exited.current = true
      onExit()
    }

    carTelemetry.x = wrappedCar.x
    carTelemetry.z = wrappedCar.z
    carTelemetry.heading = wrappedCar.heading

    if (rig.current) {
      rig.current.position.set(wrappedCar.x, 0, wrappedCar.z)
      rig.current.rotation.y = wrappedCar.heading
    }

    // Overhead camera at a fixed three-quarter angle, like a diorama. It never rotates with
    // the car, so the town always reads the same way; it only eases along behind it.
    if (cinematic) {
      // The film hands the camera over already in place; from here it only eases, never snaps.
      snap.current = false
      return
    }
    const { desired, lookAt } = scratch.current
    desired.set(wrappedCar.x + CAMERA_OFFSET.x, CAMERA_OFFSET.y, wrappedCar.z + CAMERA_OFFSET.z)
    camera.position.lerp(desired, snap.current ? 1 : 1 - Math.exp(-dt * 3))
    snap.current = false
    lookAt.set(camera.position.x - CAMERA_OFFSET.x, LOOK_HEIGHT, camera.position.z - CAMERA_OFFSET.z)
    camera.lookAt(lookAt)
  })

  return (
    <group ref={rig}>
      <CarBody />
      <Headlights />
    </group>
  )
}

/** The dusty 1953 Cadillac 75 (ROH3D, CC BY). The model is offset so the car turns about its centre. */

function CarBody() {
  const { scene } = useGLTF(CAR_MODEL)
  return <Clone object={scene} position={[0.09, 0, 0.24]} castShadow receiveShadow />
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

useGLTF.preload(CAR_MODEL)
