import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3, type Group, type Mesh } from 'three'
import { stepCar, wrapIntoTown, type CarState } from './car.ts'
import type { DriveInput } from './input.ts'
import { HALF_SIZE, resolveCollisions, stopAt, type Stop } from './town.ts'

const CAR_RADIUS = 1.6
const WHEEL_RADIUS = 0.38
const CAMERA_OFFSET = { x: 11, y: 21, z: -17 } as const
const START: CarState = { x: 2.2, z: -86, heading: 0, speed: 0 }

interface CarProps {
  readonly input: DriveInput
  readonly onStop: (stop: Stop | null) => void
  readonly onWrap: (count: number) => void
}

export function Car({ input, onStop, onWrap }: CarProps) {
  const rig = useRef<Group>(null)
  const wheels = useRef<Mesh[]>([])
  const car = useRef<CarState>(START)
  const lastStop = useRef<Stop | null>(null)
  const wraps = useRef(0)
  const snap = useRef(true)
  const camera = useThree((state) => state.camera)
  const scratch = useRef({ desired: new Vector3(), target: new Vector3() })

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20)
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

    if (rig.current) {
      rig.current.position.set(wrappedCar.x, 0, wrappedCar.z)
      rig.current.rotation.y = wrappedCar.heading
    }
    for (const wheel of wheels.current) wheel.rotation.x += (wrappedCar.speed * dt) / WHEEL_RADIUS

    // Overhead camera at a fixed three-quarter angle, like a diorama. It never rotates with
    // the car, so the town always reads the same way; it only eases along behind it.
    const { desired, target } = scratch.current
    desired.set(wrappedCar.x + CAMERA_OFFSET.x, CAMERA_OFFSET.y, wrappedCar.z + CAMERA_OFFSET.z)
    camera.position.lerp(desired, snap.current ? 1 : 1 - Math.exp(-dt * 3))
    snap.current = false
    target.set(camera.position.x - CAMERA_OFFSET.x, 0.8, camera.position.z - CAMERA_OFFSET.z)
    camera.lookAt(target)
  })

  const setWheel = (index: number) => (mesh: Mesh | null) => {
    if (mesh) wheels.current[index] = mesh
  }

  return (
    <group ref={rig}>
      {/* Placeholder body until the hero car model lands. */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <boxGeometry args={[1.9, 0.62, 4.6]} />
        <meshPhysicalMaterial color="#8f2a24" metalness={0.55} roughness={0.28} clearcoat={1} clearcoatRoughness={0.08} />
      </mesh>
      <mesh position={[0, 1.36, -0.35]} castShadow>
        <boxGeometry args={[1.7, 0.56, 2.3]} />
        <meshPhysicalMaterial color="#f1e9d6" metalness={0.2} roughness={0.25} clearcoat={1} />
      </mesh>
      {([[-0.95, 1.45], [0.95, 1.45], [-0.95, -1.45], [0.95, -1.45]] as const).map(([x, z], index) => (
        <mesh key={index} ref={setWheel(index)} position={[x, WHEEL_RADIUS, z]} rotation-z={Math.PI / 2} castShadow>
          <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.28, 20]} />
          <meshStandardMaterial color="#1c1a18" roughness={0.9} />
        </mesh>
      ))}
      {[-0.65, 0.65].map((x) => (
        <mesh key={x} position={[x, 0.82, 2.31]}>
          <circleGeometry args={[0.15, 16]} />
          <meshStandardMaterial color="#fff6dd" emissive="#ffe9b0" emissiveIntensity={1.4} />
        </mesh>
      ))}
    </group>
  )
}
