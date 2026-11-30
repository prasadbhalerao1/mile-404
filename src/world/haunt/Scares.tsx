import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { MeshStandardMaterial, Vector3, type Group } from 'three'
import { audio } from '../../audio/engine.ts'
import { synth } from '../../audio/synth.ts'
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
import { visit, windowVisit } from './visit.ts'
import { onWrap } from '../teleport.ts'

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
const SCRATCH_DIR = new Vector3()
const SCRATCH_POS = new Vector3()
const W = (name: string): string => `/audio/world/${name}.mp3`

const STATE = {
  armedAt: 0,
  last: 0,
  fired: new Set<ScareId>(),
  active: null as { id: ScareId; at: number; x: number; z: number; heading: number } | null,
  still: { since: 0, x: 0, z: 0 },
  speed: 0,
  /** During the blackout: whether the one headlight flash is on. */
  lit: false,
  /** The diner face is drawn in the lens (false under reduced motion). */
  faceShown: false,
  /** Frames drawn since the scare began, and the blackout's flash: every beat lasts at least a few
   * frames, so a slow device can't skip it between two of them. */
  frames: 0,
  flashFrames: 0,
  flashDone: false,
  prev: { x: 0, z: 0 },
  /** A scare chosen and waiting out its vacuum: the town goes silent first. */
  pending: null as { id: ScareId; at: number } | null,
}

// Across the town's seam the car moves 200 m in a frame: carry the trackers too, or that reads as
// a burst of speed.
onWrap((dx, dz) => {
  STATE.prev.x += dx
  STATE.prev.z += dz
  STATE.still.x += dx
  STATE.still.z += dz
})

/** How long every sound is held at absolute zero before a scare lands. */
const VACUUM_MS = 1500

/** Queue a scare behind a vacuum. Reduced motion keeps it, since silence moves nothing. */
function arm(id: ScareId, now: number): void {
  STATE.pending = { id, at: now + VACUUM_MS }
  STATE.last = now
  audio.vacuum(VACUUM_MS / 1000)
}

/** Behind the camera, so the sting comes from where the visitor can't look. */
function behind(): { x: number; y: number; z: number } {
  return { x: carTelemetry.x - Math.sin(carTelemetry.heading) * 3, y: 1.6, z: carTelemetry.z - Math.cos(carTelemetry.heading) * 3 }
}


function lamps(level: number): void {
  for (let i = 0; i < LAMPS.length; i++) lampLevels[i] = level
}

function begin(id: ScareId, now: number): void {
  // Whatever was running is over: never leave the town dark or the lamps out.
  scareFlash.dark(false)
  STATE.lit = false
  STATE.frames = 0
  STATE.flashFrames = 0
  STATE.flashDone = false
  lamps(1)
  film.headlights = 1
  STATE.active = { id, at: now, x: carTelemetry.x, z: carTelemetry.z, heading: carTelemetry.heading }
  STATE.last = now
  STATE.fired.add(id)
  visit.at = 0
  const reduced = reducedMotion()
  switch (id) {
    case 'headlights':
      void audio.play(W('stinger'), 'effects', 0.9, { position: behind(), near: 4 })
      shake.amount = Math.max(shake.amount, 0.35)
      voice.caption(SCARE_CAPTIONS.headlights)
      break
    case 'blackout':
      lamps(0)
      film.headlights = 0
      scareFlash.dark(true)
      void audio.play(W('breath'), 'effects', 0.85)
      voice.caption(SCARE_CAPTIONS.blackout, 5200)
      break
    case 'face':
      // Reduced motion: no face in the lens, the caption tells it instead.
      voice.caption(reduced ? SCARE_CAPTIONS.faceReduced : SCARE_CAPTIONS.face)
      STATE.faceShown = !reduced
      void audio.play(W('stinger'), 'effects', 1, { position: behind(), near: 4 })
      shake.amount = Math.max(shake.amount, 0.3)
      break
    case 'roof':
      synth.tap(0.95, 0.4)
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

// Development only: read the state and fire any scare by hand.
if (import.meta.env.DEV) Object.assign(window, { hollowScares: STATE, hollowScare: (id: ScareId) => arm(id, performance.now()), hollowVisit: windowVisit })

/** Seconds each scare holds the stage before the town gives the lights back. */
const LENGTH: Record<ScareId, number> = { headlights: 1.4, blackout: 5.4, face: 0.9, roof: 3, radio: 2.5, knock: 4 }

/** `active`: the visitor is driving (the film is over). The 40 s settle counts from then. */
export function Scares({ active }: { active: boolean }) {
  const stranger = useRef<Group>(null)
  const ring = useRef<Group>(null)
  const geometry = useMemo(() => ({ man: figureGeometry('man'), woman: figureGeometry('woman') }), [])

  useFrame(({ camera }, delta) => {
    const now = performance.now()
    if (!active) return
    if (!STATE.armedAt) {
      STATE.armedAt = now + SETTLE_MS
      STATE.still = { since: now, x: carTelemetry.x, z: carTelemetry.z }
    }
    const { x, z } = carTelemetry
    const moved = Math.hypot(x - STATE.prev.x, z - STATE.prev.z)
    STATE.speed += (moved / Math.max(delta, 1e-3) - STATE.speed) * Math.min(1, delta * 4)
    STATE.prev.x = x
    STATE.prev.z = z
    if (moved > 0.02 || film.active) STATE.still = { since: now, x, z }

    const current = STATE.active
    const one = stranger.current
    const all = ring.current
    if (one) one.position.y = -100
    if (all) all.position.y = -100
    material.emissiveIntensity = 0

    if (!current && STATE.pending && now >= STATE.pending.at) {
      begin(STATE.pending.id, now)
      STATE.pending = null
      return
    }

    // The tab-return visit: at the driver's door, facing in; a 90 ms dip of the lights, and gone.
    if (!current && !STATE.pending && visit.at) {
      const t = now - visit.at
      if (one && t < 2600) {
        one.position.set(x + Math.cos(carTelemetry.heading) * 1.5, 0, z - Math.sin(carTelemetry.heading) * 1.5)
        one.rotation.y = carTelemetry.heading - Math.PI / 2
      }
      film.headlights = t >= 2600 && t < 2690 ? 0.04 : 1
      if (t >= 2690) visit.at = 0
      return
    }

    if (current) {
      const t = (now - current.at) / 1000
      const early = (seconds: number): boolean => t < seconds || STATE.frames <= 3
      STATE.frames++
      if (current.id === 'headlights') {
        // The lights stutter; in the second they come back, it is standing there. Then nothing.
        const standing = early(0.55)
        film.headlights = standing || reducedMotion() ? 1 : t < 1.1 ? (Math.random() > 0.5 ? 1 : 0.05) : 1
        if (one && standing) {
          const live = { x: carTelemetry.x + Math.sin(carTelemetry.heading) * 7.5, z: carTelemetry.z + Math.cos(carTelemetry.heading) * 7.5 }
          one.position.set(live.x, 0, live.z)
          one.rotation.y = carTelemetry.heading + Math.PI
          material.emissiveIntensity = 0.12
        }
      } else if (current.id === 'blackout') {
        // Dark, breathing; at 3.2 s the headlights flash once and they are all round the car.
        let flash = false
        // Reduced motion: no strobe. The dark simply lifts at the end.
        if (t > 3.2 && !STATE.flashDone && !reducedMotion()) {
          STATE.flashFrames++
          flash = STATE.flashFrames <= 3 || t < 3.45
          STATE.flashDone = !flash
        }
        film.headlights = flash ? 1 : 0
        if (flash !== STATE.lit) {
          STATE.lit = flash
          scareFlash.dark(!flash)
        }
        if (all && flash) {
          all.position.set(current.x, 0, current.z)
          material.emissiveIntensity = 0.3
        }
        if (t > LENGTH.blackout) lamps(1)
      } else if (current.id === 'face' && STATE.faceShown && one && early(0.5)) {
        // One of them, pressed against the lens: the blank head fills the frame.
        camera.getWorldDirection(SCRATCH_DIR)
        const head = SCRATCH_POS.copy(camera.position).addScaledVector(SCRATCH_DIR, 0.75)
        one.position.set(head.x, head.y - 1.68, head.z)
        one.rotation.y = Math.atan2(-SCRATCH_DIR.x, -SCRATCH_DIR.z)
        material.emissiveIntensity = t < 0.1 || (t > 0.22 && t < 0.32) ? 0.55 : 0.15
      } else if (current.id === 'knock') {
        // Beside the driver's door, facing in, until the visitor drives away.
        if (one && t < LENGTH.knock) {
          one.position.set(current.x + Math.cos(current.heading) * 1.6, 0, current.z - Math.sin(current.heading) * 1.6)
          one.rotation.y = current.heading - Math.PI / 2
        }
      }
      if (t > LENGTH[current.id]) {
        film.headlights = 1
        lamps(1)
        if (current.id === 'blackout') scareFlash.dark(false)
        STATE.active = null
      }
      return
    }

    if (STATE.pending || now < STATE.armedAt || now - STATE.last < GAP_MS) return
    for (const zone of ZONES) {
      if (STATE.fired.has(zone.id) || STATE.speed < zone.speed) continue
      if (Math.hypot(x - zone.x, z - zone.z) < zone.radius) return arm(zone.id, now)
    }
    if (!STATE.fired.has('knock') && now - STATE.still.since > IDLE_MS) arm('knock', now)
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
