import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CanvasTexture, Color, DoubleSide, Euler, Matrix4, OctahedronGeometry, PlaneGeometry, Quaternion, SRGBColorSpace, Vector3, type InstancedMesh } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { soundscape } from '../audio/soundscape.ts'
import { Kit } from './architecture/kit.ts'
import { POLES, POWER_LINE_X } from './furniture.ts'
import { carTelemetry } from './telemetry.ts'
import { HALF_SIZE, buildingAt, surfaceAt } from './town.ts'
import { useQuality } from './quality.ts'

// The town's small movements: dry grass, crows on the wires, tumbleweeds, dust in the air.
// Everything here is instanced and animated from the frame loop, never through React state.

function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

const DUST_COUNT = 260
const m = new Matrix4()
const q = new Quaternion()
const e = new Euler()
const p = new Vector3()
const s = new Vector3()

/** Tufts of dry bunchgrass: two crossed cards with painted blades, about 1,800 in one draw call. */
function Grass() {
  const { geometry, texture } = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 64
    const g = c.getContext('2d')!
    const random = seeded(7)
    for (let i = 0; i < 26; i++) {
      const x = 8 + random() * 48
      g.strokeStyle = `hsl(${38 + random() * 12} ${30 + random() * 25}% ${48 + random() * 22}%)`
      g.lineWidth = 1.5 + random() * 1.5
      g.beginPath()
      g.moveTo(32 + (x - 32) * 0.3, 64)
      g.quadraticCurveTo(x, 40, x + (random() - 0.5) * 18, 6 + random() * 24)
      g.stroke()
    }
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    const a = new PlaneGeometry(1, 0.7).translate(0, 0.35, 0)
    const b = a.clone().rotateY(Math.PI / 2)
    return { geometry: mergeGeometries([a, b])!, texture: t }
  }, [])
  const mesh = useRef<InstancedMesh>(null)
  const count = useMemo(() => {
    const random = seeded(1961)
    const items: [number, number, number, number][] = []
    let guard = 0
    while (items.length < 1800 && guard++ < 20000) {
      const x = (random() * 2 - 1) * HALF_SIZE
      const z = (random() * 2 - 1) * HALF_SIZE
      const ground = surfaceAt(x, z)
      if ((ground !== 'dirt' && ground !== 'gravel') || buildingAt(x, z, 0.5)) continue
      items.push([x, z, random() * Math.PI, 0.5 + random() * 0.9])
    }
    return items
  }, [])
  const ready = useRef(false)
  useFrame(() => {
    if (ready.current || !mesh.current) return
    const color = new Color()
    const random = seeded(3)
    count.forEach(([x, z, r, k], i) => {
      m.compose(p.set(x, 0, z), q.setFromEuler(e.set(0, r, 0)), s.set(k, k * (0.8 + random() * 0.5), k))
      mesh.current!.setMatrixAt(i, m)
      mesh.current!.setColorAt(i, color.setHSL(0.1 + random() * 0.04, 0.3, 0.62 + random() * 0.2))
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
    ready.current = true
  })
  // Lower tiers draw fewer tufts; the list is in random order, so cutting it thins evenly.
  const { detail } = useQuality()
  useEffect(() => {
    if (mesh.current) mesh.current.count = Math.round(count.length * detail)
  }, [count, detail])
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, count.length]} receiveShadow>
      <meshStandardMaterial map={texture} alphaTest={0.45} side={DoubleSide} roughness={1} />
    </instancedMesh>
  )
}

const WIRE_Y = 8.65
const SAG = 0.9

/** Crows along the telegraph wire. They lift off when the car comes close, and come back later. */
function Crows() {
  const geometry = useMemo(() => {
    const k = new Kit()
    k.box('trim', 0, 0.12, 0, 0.12, 0.13, 0.32, '#151413')
    k.box('trim', 0, 0.2, 0.17, 0.09, 0.09, 0.11, '#151413')
    k.box('trim', 0, 0.19, 0.25, 0.03, 0.03, 0.07, '#2a2826')
    k.box('trim', 0, 0.12, -0.22, 0.1, 0.03, 0.16, '#151413', -0.3)
    for (const side of [-1, 1]) k.box('trim', side * 0.08, 0.14, -0.02, 0.03, 0.1, 0.24, '#1d1c1a')
    return k.merged().get('trim')!
  }, [])
  const birds = BIRDS
  const mesh = useRef<InstancedMesh>(null)
  useFrame(({ clock }, delta) => {
    if (!mesh.current) return
    const dt = Math.min(delta, 0.05)
    birds.forEach((bird, i) => {
      const near = Math.hypot(carTelemetry.x - bird.home.x, carTelemetry.z - bird.home.z)
      if (!bird.flying && !bird.gone && near < 15) {
        bird.flying = 0.001
        soundscape.crow(bird.at)
        bird.velocity.set(Math.sign(bird.home.x - carTelemetry.x || 1) * (3 + bird.seed * 3), 4 + bird.seed * 2, (bird.seed - 0.5) * 6)
      }
      if (bird.flying) {
        bird.flying += dt
        bird.velocity.y += dt * 0.6
        bird.at.addScaledVector(bird.velocity, dt)
        if (bird.flying > 7) {
          bird.flying = 0
          bird.gone = clock.elapsedTime
        }
      }
      // Back on the wire once the car has gone away and some time has passed.
      if (bird.gone && clock.elapsedTime - bird.gone > 40 && near > 35) {
        bird.gone = 0
        bird.at.copy(bird.home)
      }
      const flap = bird.flying ? Math.sin(clock.elapsedTime * 22 + i) * 0.5 : Math.sin(clock.elapsedTime * 0.7 + i) * 0.08
      const heading = bird.flying ? Math.atan2(bird.velocity.x, bird.velocity.z) : bird.turn
      m.compose(p.copy(bird.at), q.setFromEuler(e.set(flap * 0.3, heading, 0)), s.setScalar(bird.gone ? 0 : 1.3))
      mesh.current!.setMatrixAt(i, m)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, birds.length]} castShadow frustumCulled={false}>
      <meshStandardMaterial vertexColors roughness={0.7} />
    </instancedMesh>
  )
}

/** Tumbleweeds blown down the streets by the east wind; the car can send one spinning away. */
function Tumbleweeds() {
  const geometry = useMemo(() => {
    const k = new Kit()
    const random = seeded(99)
    for (let i = 0; i < 70; i++) {
      const a = random() * Math.PI * 2
      const b = Math.acos(random() * 2 - 1)
      const r = 0.25 + random() * 0.3
      k.at(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, a, () => k.box('trim', 0, Math.sin(b) * Math.sin(a) * r, 0, 0.025, 0.025, 0.7, '#8a7452', random() * 3, random() * 3))
    }
    return k.merged().get('trim')!
  }, [])
  const weeds = WEEDS
  const mesh = useRef<InstancedMesh>(null)
  useFrame(({ clock }, delta) => {
    if (!mesh.current) return
    const dt = Math.min(delta, 0.05)
    weeds.forEach((weed, i) => {
      const dx = weed.at.x - carTelemetry.x
      const dz = weed.at.z - carTelemetry.z
      const d = Math.hypot(dx, dz)
      if (d < 2.6) weed.velocity.set((dx / d) * 9, 0, (dz / d) * 9)
      // Gusts come and go; the wind always pulls back east.
      const gust = 1 + Math.sin(clock.elapsedTime * 0.4 + weed.phase) * 0.6
      weed.velocity.x += (2.2 * gust - weed.velocity.x) * dt * 0.5
      weed.velocity.z *= 1 - dt * 0.6
      const next = weed.at.clone().addScaledVector(weed.velocity, dt)
      if (buildingAt(next.x, next.z, 0.4)) weed.velocity.set(-weed.velocity.x * 0.3, 0, weed.velocity.z + 2)
      else weed.at.copy(next)
      if (weed.at.x > HALF_SIZE) weed.at.x -= HALF_SIZE * 2
      if (Math.abs(weed.at.z) > HALF_SIZE) weed.at.z = -Math.sign(weed.at.z) * HALF_SIZE
      weed.spin += (weed.velocity.length() / 0.55) * dt
      const hop = Math.abs(Math.sin(clock.elapsedTime * 3 + weed.phase)) * 0.25
      m.compose(p.set(weed.at.x, 0.55 + hop, weed.at.z), q.setFromEuler(e.set(0, Math.atan2(weed.velocity.x, weed.velocity.z), -weed.spin)), s.setScalar(1))
      mesh.current!.setMatrixAt(i, m)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, weeds.length]} castShadow frustumCulled={false}>
      <meshStandardMaterial vertexColors roughness={1} />
    </instancedMesh>
  )
}

/** Fine dust hanging in the air around the car; it catches the low sun and the headlights. */
function Dust() {
  const count = Math.round(DUST_COUNT * useQuality().detail)
  const motes = MOTES
  const geometry = useMemo(() => new OctahedronGeometry(0.035, 0), [])
  const mesh = useRef<InstancedMesh>(null)
  useFrame(({ clock }, delta) => {
    if (!mesh.current) return
    const t = clock.elapsedTime
    motes.forEach((mote, i) => {
      if (i >= count) return
      mote.x += (0.35 + Math.sin(t * 0.3 + i) * 0.2) * delta
      mote.y += Math.sin(t * 0.8 + i * 1.7) * 0.05 * delta
      // Keep a cube of dust centred on the car, wrapping motes round its edges.
      const rx = ((mote.x - carTelemetry.x + 18) % 36 + 36) % 36 - 18
      const rz = ((mote.z - carTelemetry.z + 18) % 36 + 36) % 36 - 18
      m.compose(p.set(carTelemetry.x + rx, mote.y, carTelemetry.z + rz), q.identity(), s.setScalar(0.6 + (i % 5) * 0.2))
      mesh.current!.setMatrixAt(i, m)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} key={count} args={[geometry, undefined, count]} frustumCulled={false}>
      <meshStandardMaterial color="#e6d4b0" emissive="#6b5a40" emissiveIntensity={0.4} transparent opacity={0.55} roughness={1} depthWrite={false} />
    </instancedMesh>
  )
}

export function Ambient() {
  return (
    <group>
      <Grass />
      <Crows />
      <Tumbleweeds />
      <Dust />
    </group>
  )
}

// One town per page, so the animated state lives at module scope, outside React.
const BIRDS = makeBirds()
function makeBirds() {
  const random = seeded(13)
  return Array.from({ length: 16 }, () => {
    const span = Math.floor(random() * (POLES.length - 1))
    const t = 0.15 + random() * 0.7
    const z = POLES[span]! + t * 30
    const x = POWER_LINE_X + [-1.1, 0, 1.1][Math.floor(random() * 3)]!
    const home = new Vector3(x, WIRE_Y - SAG * 4 * t * (1 - t), z)
    return { home, at: home.clone(), velocity: new Vector3(), flying: 0, gone: 0, turn: random() * Math.PI * 2, seed: random() }
  })
}

// One town per page, so the animated state lives at module scope, outside React.
const WEEDS = makeWeeds()
function makeWeeds() {
  const random = seeded(5)
  return Array.from({ length: 6 }, (_, i) => ({
    at: new Vector3(i % 2 ? (random() - 0.5) * 6 : -HALF_SIZE + random() * 2 * HALF_SIZE, 0.55, i % 2 ? -HALF_SIZE + random() * 2 * HALF_SIZE : (random() - 0.5) * 6),
    velocity: new Vector3(1.6 + random() * 1.4, 0, (random() - 0.5) * 0.4),
    spin: 0,
    phase: random() * 10,
  }))
}

// One town per page, so the animated state lives at module scope, outside React.
const MOTES = makeMotes()
function makeMotes() {
  const random = seeded(17)
  return Array.from({ length: DUST_COUNT }, () => new Vector3(random() * 36 - 18, random() * 6 + 0.3, random() * 36 - 18))
}
