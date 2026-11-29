import { useFrame, useThree } from '@react-three/fiber'
import { Clone, useGLTF } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import { Shape, Vector3, type Group, type SpotLight } from 'three'
import { stepCar, wrapIntoTown, type CarState } from './car.ts'
import { teleportRequest } from './teleport.ts'
import type { DriveInput } from './input.ts'
import { HALF_SIZE, OLD_RAMP, resolveCollisions, stopAt, type Stop } from './town.ts'

const CAR_RADIUS = 1.6
const CAR_MODEL = '/assets/models/hero_car.glb'
const CAMERA_OFFSET = { x: 11, y: 21, z: -17 } as const
const START: CarState = { x: 2.2, z: -86, heading: 0, speed: 0 }

interface CarProps {
  readonly input: DriveInput
  readonly onStop: (stop: Stop | null) => void
  readonly onWrap: (count: number) => void
  /** Once true, driving onto the old ramp ends the story. */
  readonly rampOpen: boolean
  readonly onExit: () => void
  /** Where the guide arrow beside the car points, or null to hide it. */
  readonly target: { x: number; z: number } | null
}

export function Car({ input, onStop, onWrap, rampOpen, onExit, target }: CarProps) {
  const arrow = useRef<Group>(null)
  const exited = useRef(false)
  const rig = useRef<Group>(null)
  const car = useRef<CarState>(START)
  const lastStop = useRef<Stop | null>(null)
  const wraps = useRef(0)
  const snap = useRef(true)
  const camera = useThree((state) => state.camera)
  const scratch = useRef({ desired: new Vector3(), lookAt: new Vector3() })

  useFrame((_, delta) => {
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
      wraps.current += 1
      snap.current = true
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

    if (rig.current) {
      rig.current.position.set(wrappedCar.x, 0, wrappedCar.z)
      rig.current.rotation.y = wrappedCar.heading
    }

    // The guide arrow circles the car on the ground, pointing at the next objective.
    if (arrow.current) {
      arrow.current.visible = target !== null && Math.hypot(target.x - wrappedCar.x, target.z - wrappedCar.z) > 9
      if (target) {
        const bearing = Math.atan2(target.x - wrappedCar.x, target.z - wrappedCar.z)
        arrow.current.position.set(wrappedCar.x + Math.sin(bearing) * 4.2, 0.08, wrappedCar.z + Math.cos(bearing) * 4.2)
        arrow.current.rotation.y = bearing
      }
    }

    // Overhead camera at a fixed three-quarter angle, like a diorama. It never rotates with
    // the car, so the town always reads the same way; it only eases along behind it.
    const { desired, lookAt } = scratch.current
    desired.set(wrappedCar.x + CAMERA_OFFSET.x, CAMERA_OFFSET.y, wrappedCar.z + CAMERA_OFFSET.z)
    camera.position.lerp(desired, snap.current ? 1 : 1 - Math.exp(-dt * 3))
    snap.current = false
    lookAt.set(camera.position.x - CAMERA_OFFSET.x, 0.8, camera.position.z - CAMERA_OFFSET.z)
    camera.lookAt(lookAt)
  })

  return (
    <>
      <group ref={rig}>
        <CarBody />
        <Headlights />
      </group>
      <GuideArrow ref={arrow} />
    </>
  )
}

/** The dusty 1953 Cadillac 75 (ROH3D, CC BY). The model is offset so the car turns about its centre. */
/** A painted chevron on the asphalt, like a road marking, pointing the way. */
function GuideArrow({ ref }: { ref: React.Ref<Group> }) {
  const shape = useMemo(() => {
    const s = new Shape()
    s.moveTo(0, 1.1)
    s.lineTo(0.9, -0.5)
    s.lineTo(0, -0.1)
    s.lineTo(-0.9, -0.5)
    s.closePath()
    return s
  }, [])
  return (
    <group ref={ref}>
      <mesh rotation-x={-Math.PI / 2}>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial color="#ffd27a" emissive="#ffb347" emissiveIntensity={1.4} transparent opacity={0.9} depthWrite={false} />
      </mesh>
    </group>
  )
}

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
