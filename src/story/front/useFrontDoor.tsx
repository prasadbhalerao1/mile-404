import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { audio } from '../../audio/engine.ts'
import { soundscape } from '../../audio/soundscape.ts'
import { voice } from '../../audio/voice.ts'
import { WELCOME_LINES } from '../../lore/welcome.ts'
import { film } from '../../world/film/drive.ts'
import { carTelemetry } from '../../world/telemetry.ts'
import { CAR_START, STOPS } from '../../world/town.ts'
import { readMemory, writeMemory } from '../memory.ts'
import { Register } from '../moments/Register.tsx'
import { DisconnectBox, ProjectorBooth, TransmitterHut } from './moments/Missions.tsx'
import { resetShow, show } from './show.ts'
import { clearRun, readRun, writeRun } from './save.ts'
import { INITIAL_WELCOME, canEnterWelcome, isNight, welcomeObjective, welcomeReducer, welcomeTarget, type WelcomeState } from './welcome.ts'

/** Seconds of golden-hour quiet before the projector starts, unless the visitor drives off first. */
const ARRIVAL_SECONDS = 25
const ARRIVAL_METRES = 70
/** How long a scene stays up after its lever, so the visitor sees the world answer. */
const AFTER_LEVER_MS = 1600
const HOME_RADIUS = 14

export type Ceremony = 'none' | 'crowd' | 'photo'

interface FrontDoor {
  readonly state: WelcomeState
  readonly objective: string
  readonly target: { x: number; z: number; label: string } | null
  readonly night: boolean
  readonly ceremony: Ceremony
  readonly canEnter: (place: string) => boolean
  readonly moment: (place: string) => ReactNode
  readonly introDone: () => void
  /** A run saved by this browser, if there is one to continue. */
  readonly saved: WelcomeState | null
  /** Continue the saved run: the world is set as it was left, instantly. */
  readonly resume: () => void
  /** True once a saved run has been continued (night arrives instantly, not over 40 s). */
  readonly resumed: boolean
}

/** What the earlier missions left behind, applied at once when a run is continued. */
function applyPast(stage: WelcomeState['stage']): void {
  if (stage === 'deadAir' || stage === 'noVacancy' || stage === 'homecoming') show.projector = 'dark'
  if (stage === 'noVacancy' || stage === 'homecoming') {
    show.beacon = false
    show.antennaTracks = true
  }
  if (stage === 'homecoming') show.motel = 'dark'
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms))
const near = (x: number, z: number, r: number): boolean => Math.hypot(carTelemetry.x - x, carTelemetry.z - z) < r

/**
 * "The Welcome Never Ends" (docs/HOMEPAGE_STORY.md): the homepage's missions, their timeline and
 * their scenes. The canvas reacts through `show`; the stage renders what this returns.
 */
export function useFrontDoor({ enabled, roadName, close, isOpen }: { enabled: boolean; roadName: string; close: () => void; isOpen: () => boolean }): FrontDoor {
  const [state, dispatch] = useReducer(welcomeReducer, INITIAL_WELCOME)
  const [ceremony, setCeremony] = useState<Ceremony>('none')
  const live = useRef(true)
  const [saved] = useState(() => (enabled ? readRun() : null))
  const [resumed, setResumed] = useState(false)
  const restoring = useRef(false)

  // Every finished step is saved in this browser; the ending clears it.
  useEffect(() => {
    if (!enabled) return
    if (state.stage === 'home') clearRun()
    else writeRun(state)
  }, [enabled, state])

  useEffect(() => {
    resetShow()
    live.current = true
    return () => {
      live.current = false
    }
  }, [])

  /** The ending: the car stops, the crowd, the applause, the board, the photograph. */
  const guestOfHonour = async (): Promise<void> => {
    setCeremony('crowd')
    show.crowd = true
    show.backSeat = false
    show.projector = 'running'
    show.beacon = true
    show.motel = 'cycling'
    void audio.play('/audio/world/applause.mp3', 'ambience', 0.5)
    await wait(2200)
    await voice.say(WELCOME_LINES.honour)
    // By now the light has come back. The crowd and the car, as they stand: this frame is the photograph.
    show.snapshot = true
    show.population = 1215
    await wait(1800)
    if (!live.current) return
    setCeremony('photo')
    void audio.play('/audio/world/jingle-almost.mp3', 'music', 0.8)
    window.setTimeout(() => void voice.say(WELCOME_LINES.me), 2200)
    await wait(6500)
    if (!live.current) return
    setCeremony('none')
    void voice.say(WELCOME_LINES.stay)
  }

  // Each stage's own timeline: started when the stage begins, torn down when it ends.
  useEffect(() => {
    if (!enabled) return
    const timers: number[] = []
    const later = (ms: number, fn: () => void): void => void timers.push(window.setTimeout(fn, ms))
    const every = (ms: number, fn: () => void): void => void timers.push(window.setInterval(fn, ms))

    switch (state.stage) {
      case 'arrival': {
        const roll = (): void => dispatch({ type: 'projectorRolls' })
        later(ARRIVAL_SECONDS * 1000, roll)
        later(7000, () => void voice.say(WELCOME_LINES.hello))
        every(500, () => {
          if (!near(CAR_START.x, CAR_START.z, ARRIVAL_METRES)) roll()
        })
        break
      }
      case 'showing': {
        // Show time: the projector rattles into life, and the light starts to go.
        show.projector = 'running'
        if (restoring.current) {
          // Continued run: the film is already live and the night already here.
          show.liveAt = performance.now()
          soundscape.nightNow()
          break
        }
        show.liveAt = performance.now() + 16000
        soundscape.nightfall()
        later(14500, () => void voice.say(WELCOME_LINES.showtime))
        // The car on the screen turns its headlights on; the real ones answer.
        later(16300, () => flicker([0, 1, 0.2, 1, 0, 1]))
        break
      }
      case 'deadAir': {
        if (restoring.current) soundscape.nightNow()
        show.beacon = true
        let i = 0
        every(16000, () => {
          if (isOpen()) return
          void voice.say(WELCOME_LINES.speakers[i++ % WELCOME_LINES.speakers.length]!)
        })
        later(2500, () => {
          if (!isOpen()) void voice.say(WELCOME_LINES.speakers[i++]!)
        })
        break
      }
      case 'noVacancy':
        if (restoring.current) soundscape.nightNow()
        show.motel = 'cycling'
        break
      case 'homecoming':
        if (restoring.current) soundscape.nightNow()
        show.waveAt = performance.now()
        show.backSeat = true
        every(300, () => {
          if (near(CAR_START.x, CAR_START.z, HOME_RADIUS)) dispatch({ type: 'arrivedHome' })
        })
        break
      case 'home':
        later(0, () => void guestOfHonour())
        break
    }
    return () => timers.forEach((t) => window.clearTimeout(t))
    // guestOfHonour is stable for the life of the stage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, state.stage])

  const afterLever = (then: () => void): void => {
    window.setTimeout(() => {
      close()
      then()
    }, AFTER_LEVER_MS)
  }

  const projectorStopped = useCallback(() => {
    dispatch({ type: 'projectorStopped' })
    show.projector = 'dark'
    afterLever(() => {
      // A split second on the black screen: someone standing behind the car.
      const now = performance.now()
      show.figureOnScreen = { from: now + 1000, to: now + 1700 }
      window.setTimeout(() => void voice.say(WELCOME_LINES.booth), 2300)
      window.setTimeout(() => {
        voice.playEffect('static', 0.45)
        void voice.say(WELCOME_LINES.picture)
      }, 4800)
    })
    // afterLever only schedules; it holds no state of its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const transmitterCut = useCallback(() => {
    dispatch({ type: 'transmitterCut' })
    show.beacon = false
    show.antennaTracks = true
    voice.stop()
    afterLever(() => {
      // Three seconds in which the whole town makes no sound at all.
      soundscape.silence(3000)
      window.setTimeout(() => {
        void voice.say(WELCOME_LINES.rooms).then(() => window.setTimeout(() => void voice.say(WELCOME_LINES.turning), 900))
      }, 3600)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const signCut = useCallback(() => {
    dispatch({ type: 'signCut' })
    show.motel = 'dark'
    afterLever(() => {
      const now = performance.now()
      show.windowFigure = { from: now + 1800, to: now + 5200 }
      window.setTimeout(() => void voice.say(WELCOME_LINES.sitting), 2600)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onSign = useCallback((note: string) => {
    dispatch({ type: 'signed', note })
    if (note.trim()) writeMemory((m) => ({ ...m, notes: [...m.notes, note.trim()].slice(-5) }))
  }, [])

  const targetPlace = welcomeTarget(state)
  const stop = targetPlace && targetPlace !== 'home' ? STOPS.find((s) => s.place === targetPlace) : null
  const target = targetPlace === 'home' ? { x: CAR_START.x, z: CAR_START.z + 6, label: 'Main Street' } : stop ? { x: stop.x, z: stop.z, label: stop.label } : null

  const moment = (place: string): ReactNode => {
    switch (place) {
      case 'drivein':
        return <ProjectorBooth onStopped={projectorStopped} />
      case 'radio':
        return <TransmitterHut roadName={roadName} tuned={state.tuned} onTuned={() => dispatch({ type: 'tuned' })} onCut={transmitterCut} />
      case 'register':
        return <Register signed={state.signed} previousNotes={readMemory().notes} onSign={onSign} />
      case 'disconnect':
        return <DisconnectBox onCut={signCut} />
      default:
        return null
    }
  }

  return {
    state,
    objective: welcomeObjective(state),
    target,
    night: isNight(state),
    ceremony,
    canEnter: (place) => canEnterWelcome(state, place),
    moment,
    introDone: () => dispatch({ type: 'introDone' }),
    saved,
    resumed,
    resume: () => {
      if (!saved) return
      restoring.current = true
      applyPast(saved.stage)
      setResumed(true)
      dispatch({ type: 'resume', state: saved })
    },
  }
}

/** The car's headlights flicker through a pattern of levels, 90 ms a step. */
function flicker(levels: number[]): void {
  levels.forEach((level, i) => window.setTimeout(() => (film.headlights = level), i * 90))
}
