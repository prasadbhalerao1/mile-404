import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { audio, type Loop } from '../../audio/engine.ts'
import { show } from '../../story/front/show.ts'
import { LAMPS } from '../furniture.ts'
import { lampLevels } from '../lampLevels.ts'
import { carTelemetry } from '../telemetry.ts'
import { Crowd } from './Crowd.tsx'
import { FilmFigures } from './FilmFigures.tsx'
import { Mast } from './Mast.tsx'
import { Motel } from './Motel.tsx'
import { Screen } from './Screen.tsx'

const PROJECTOR = { x: -50.5, y: 2.4, z: 30 }
/** After the sign dies the town is dark; on the way home each lamp relights once the car passes it. */
const RELIGHT_RADIUS = 9

/**
 * The homepage's set pieces for "The Welcome Never Ends". Each reads the story's cues from
 * `show` every frame; nothing here owns story state.
 */
export function Welcome() {
  const rattle = useRef<Loop | null>(null)
  const relit = useRef(new Set<number>())

  useEffect(
    () => () => {
      rattle.current?.stop(0.2)
      lampLevels.length = 0
    },
    [],
  )

  useFrame(() => {
    // The projector's rattle, out at the booth, while it runs (and a moment after, as it winds down).
    if (show.projector === 'running' && !rattle.current && audio.unlocked) {
      rattle.current = audio.loop('/audio/sfx/projector.mp3', { bus: 'ambience', level: 0, position: PROJECTOR, near: 6 })
      rattle.current.fade(0.55, 2)
    }
    if (show.projector !== 'running' && rattle.current) {
      rattle.current.rate(0.7, 2)
      rattle.current.stop(2.5)
      rattle.current = null
    }

    // The town's streetlamps: dark once the motel sign dies, relit one by one behind the car on
    // the way home, all on again when the welcome restarts.
    const dark = show.motel === 'dark' && !show.crowd
    LAMPS.forEach((lamp, i) => {
      if (!dark) {
        lampLevels[i] = 1
        return
      }
      if (show.waveAt && Math.hypot(carTelemetry.x - lamp.x, carTelemetry.z - lamp.z) < RELIGHT_RADIUS) relit.current.add(i)
      lampLevels[i] = relit.current.has(i) ? 1 : 0
    })
  })

  return (
    <group>
      <Screen />
      <FilmFigures />
      <Mast />
      <Motel />
      <Crowd />
      <Snapshot />
    </group>
  )
}

/** When the story asks, the frame just drawn is kept: it becomes the 1961 photograph. */
function Snapshot() {
  const gl = useThree((state) => state.gl)
  // Priority 2: after the frame has been drawn (the post-processing renders at priority 1).
  useFrame(() => {
    if (!show.snapshot) return
    show.snapshot = false
    try {
      show.photo = gl.domElement.toDataURL('image/jpeg', 0.86)
    } catch {
      show.photo = ''
    }
  }, 2)
  return null
}
