import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { MeshStandardMaterial, type Group } from 'three'
import { audio } from '../../audio/engine.ts'
import { voice } from '../../audio/voice.ts'
import { SCARE_CAPTIONS } from '../../lore/scares.ts'
import { shake } from '../camera.ts'
import { film } from '../film/drive.ts'
import { LAMPS } from '../furniture.ts'
import { lampLevels } from '../lampLevels.ts'
import { carTelemetry } from '../telemetry.ts'
import { DRIVE_IN, FRONTAGE, WATER_TOWER, roomDoorZ } from '../town.ts'
import { figureGeometry } from './figures.ts'
import { reducedMotion, scareFlash } from './scares.ts'

// The 404's jump scares. Each one waits in a place, fires once per visit, and only after the
// visitor has had time to settle: the town lets them think it is only a quiet ruin first.

type ScareId = 'headlights' | 'blackout' | 'face' | 'roof' | 'radio' | 'knock'

interface Zone {
  readonly id: Exclude<ScareId, 'knock'>
  readonly x: number
  readonly z: number
  readonly radius: number
  /** Only while the car is moving at least this fast (m/s). */
  readonly speed: number
}

const ZONES: readonly Zone[] = [
  { id: 'headlights', x: 0, z: roomDoorZ(2), radius: 9, speed: 5 }, // Main Street, passing the motel
  { id: 'blackout', x: 0, z: 4, radius: 6, speed: 0 }, // the crossroads
  { id: 'face', x: -FRONTAGE + 1.5, z: -15, radius: 5, speed: 0 }, // the diner window
  { id: 'roof', x: WATER_TOWER.x, z: WATER_TOWER.z, radius: 11, speed: 0 }, // under the water tower
  { id: 'radio', x: DRIVE_IN.x, z: DRIVE_IN.z, radius: 16, speed: 0 }, // the drive-in lot
]

/** Nothing fires in the first 40 s of a visit, and never two within 25 s of each other. */
const SETTLE_MS = 40_000
const GAP_MS = 25_000
/** Standing still this long in the dark earns a knock on the window. */
const IDLE_MS = 32_000
const RING = 8
const W = (name: string): string => `/audio/world/${name}.mp3`

const STATE = {
  armedAt: 0,
  last: 0,
  fired: new Set<ScareId>(),
  active: null as { id: ScareId; at: number; x: number; z: number; heading: number } | null,
  still: { since: 0, x: 0, z: 0 },
  speed: 0,
  prev: { x: 0, z: 0 },
}

function lamps(level: number): void {
  for (let i = 0; i < LAMPS.length; i++) lampLevels[i] = level
}

function begin(id: ScareId, now: number): void {
  STATE.active = { id, at: now, x: carTelemetry.x, z: carTelemetry.z, heading: carTelemetry.heading }
  STATE.last = now
  STATE.fired.add(id)
  const reduced = reducedMotion()
  switch (id) {
    case 'headlights':
      void audio.play(W('stinger'), 'effects', 0.9)
      shake.amount = Math.max(shake.amount, 0.35)
      voice.caption(SCARE_CAPTIONS.headlights)
      break
    case 'blackout':
      lamps(0)
      film.headlights = 0
      void audio.play(W('breath'), 'effects', 0.85)
      voice.caption(SCARE_CAPTIONS.blackout, 5200)
      break
    case 'face':
      if (reduced) {
        voice.caption(SCARE_CAPTIONS.faceReduced)
      } else {
        scareFlash.face()
        voice.caption(SCARE_CAPTIONS.face)
      }
      void audio.play(W('stinger'), 'effects', 1)
      shake.amount = Math.max(shake.amount, 0.3)
      break
    case 'roof':
      void audio.play(W('thump'), 'effects', 1)
      shake.amount = Math.max(shake.amount, 0.55)
      voice.caption(SCARE_CAPTIONS.roof)
      window.setTimeout(() => void audio.play(W('breath'), 'effects', 0.4), 1600)
      break
    case 'radio':
      void audio.play(W('tuning'), 'effects', 1, { rate: 0.7 })
      void audio.play(W('phone-N2'), 'effects', 1, { rate: 0.62 })
      void audio.play(W('stinger'), 'effects', 0.45)
      shake.amount = Math.max(shake.amount, 0.2)
      voice.caption(SCARE_CAPTIONS.radio)
      break
    case 'knock':
      void audio.play(W('thump'), 'effects', 0.35, { rate: 1.8 })
      window.setTimeout(() => void audio.play(W('thump'), 'effects', 0.35, { rate: 1.8 }), 320)
      voice.caption(SCARE_CAPTIONS.knock)
      break
  }
}

/** One material for every figure here, so a flash of light can catch them all at once. */
const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: '#cfc8b8', emissiveIntensity: 0 })

/** Seconds each scare holds the stage before the town gives the lights back. */
const LENGTH: Record<ScareId, number> = { headlights: 1.4, blackout: 5.4, face: 0.6, roof: 3, radio: 2.5, knock: 4 }

export function Scares() {
  const stranger = useRef<Group>(null)
  const ring = useRef<Group>(null)
  const geometry = useMemo(() => ({ man: figureGeometry('man'), woman: figureGeometry('woman') }), [])

  useFrame((_, delta) => {
    const now = performance.now()
    if (!STATE.armedAt) STATE.armedAt = now + SETTLE_MS
    const { x, z } = carTelemetry
    const moved = Math.hypot(x - STATE.prev.x, z - STATE.prev.z)
    STATE.speed += (moved / Math.max(delta, 1e-3) - STATE.speed) * Math.min(1, delta * 4)
    STATE.prev.x = x
    STATE.prev.z = z
    if (moved > 0.02 || film.active) STATE.still = { since: now, x, z }

    const active = STATE.active
    const one = stranger.current
    const all = ring.current
    if (one) one.position.y = -100
    if (all) all.position.y = -100
    material.emissiveIntensity = 0

    if (active) {
      const t = (now - active.at) / 1000
      if (active.id === 'headlights') {
        // The lights stutter; in the second they come back, it is standing there. Then nothing.
        film.headlights = t < 0.55 ? 1 : t < 1.1 ? (Math.random() > 0.5 ? 1 : 0.05) : 1
        if (one && t < 0.55) {
          const live = { x: carTelemetry.x + Math.sin(carTelemetry.heading) * 7.5, z: carTelemetry.z + Math.cos(carTelemetry.heading) * 7.5 }
          one.position.set(live.x, 0, live.z)
          one.rotation.y = carTelemetry.heading + Math.PI
          material.emissiveIntensity = 0.12
        }
      } else if (active.id === 'blackout') {
        // Dark, breathing; at 3.2 s the headlights flash once and they are all round the car.
        const flash = t > 3.2 && t < 3.45
        film.headlights = flash ? 1 : 0
        if (all && flash) {
          all.position.set(active.x, 0, active.z)
          material.emissiveIntensity = 0.3
        }
        if (t > LENGTH.blackout) lamps(1)
      } else if (active.id === 'knock') {
        // Beside the driver's door, facing in, until the visitor drives away.
        if (one && t < LENGTH.knock) {
          one.position.set(active.x + Math.cos(active.heading) * 1.6, 0, active.z - Math.sin(active.heading) * 1.6)
          one.rotation.y = active.heading - Math.PI / 2
        }
      }
      if (t > LENGTH[active.id]) {
        film.headlights = 1
        lamps(1)
        STATE.active = null
      }
      return
    }

    if (now < STATE.armedAt || now - STATE.last < GAP_MS) return
    for (const zone of ZONES) {
      if (STATE.fired.has(zone.id) || STATE.speed < zone.speed) continue
      if (Math.hypot(x - zone.x, z - zone.z) < zone.radius) return begin(zone.id, now)
    }
    if (!STATE.fired.has('knock') && now - STATE.still.since > IDLE_MS) begin('knock', now)
  })

  return (
    <group>
      <group ref={stranger} position-y={-100}>
        <mesh geometry={geometry.man} material={material} castShadow />
      </group>
      <group ref={ring} position-y={-100}>
        {Array.from({ length: RING }, (_, i) => {
          const a = (i / RING) * Math.PI * 2
          return (
            <mesh
              key={i}
              geometry={i % 2 ? geometry.woman : geometry.man}
              material={material}
              position={[Math.sin(a) * 4.6, 0, Math.cos(a) * 4.6]}
              rotation-y={a + Math.PI}
            />
          )
        })}
      </group>
    </group>
  )
}
