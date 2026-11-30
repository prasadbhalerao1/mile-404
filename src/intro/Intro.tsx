import { useProgress } from '@react-three/drei'
import { roadOpening, useRoadReady, useTownArrived, useWarmProgress, warmup } from '../world/warmState.ts'
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { audio, type Loop } from '../audio/engine.ts'
import { soundscape } from '../audio/soundscape.ts'
import { synth } from '../audio/synth.ts'
import { voice } from '../audio/voice.ts'
import { GATE, SOUND_CAPTIONS, TELEGRAM_TIMES as T, firstTelegram, secondTelegram } from '../lore/telegram.ts'
import { frequencyFor } from '../lore/transmission.ts'
import { reducedMotion } from '../world/haunt/scares.ts'
import { SCARE_WARNING } from '../lore/scares.ts'
import { END, film } from '../world/film/drive.ts'
import { teleport } from '../world/teleport.ts'
import { GateClock } from './GateClock.tsx'
import { Teleprinter } from './Teleprinter.tsx'
import { Reply } from './Reply.tsx'
import { MileMarker } from './MileMarker.tsx'
import { RouteStrip } from './RouteStrip.tsx'
import { readArrivalRoute } from '../routing/arrival.ts'
import { Telegram } from './Telegram.tsx'
import { freezeFilmAudio, preloadFilmAudio } from '../film/filmAudio.ts'
import './intro.css'
import './ruin.css'
import './gate.css'

// The homepage plays 'film' then 'title'; a 404 plays The Telegram: 'telegram' → 'drive' → 'ending' → 'window' → 'blink'.
type Phase = 'gate' | 'film' | 'newsreel' | 'silence' | 'june' | 'title' | 'telegram' | 'drive' | 'ending' | 'window' | 'blink' | 'handoff' | 'ignition' | 'done'

interface IntroProps {
  readonly roadName: string
  /** 'town' for the homepage; 'lost' when the visitor came in on a road that doesn't exist. */
  readonly variant: 'town' | 'lost'
  readonly onSound: (on: boolean) => void
  readonly onDone: () => void
  /** Lets the stage grade the world in black and white during the 1961 newsreel. */
  readonly onPhase: (phase: Phase) => void
  readonly onPrepareTown: () => void
  /** The homepage only: a run this browser saved, offered as Continue / Start again. */
  readonly resume?: { readonly label: string; readonly onContinue: () => void; readonly onRestart: () => void }
}

const loadWelcomeFilm = () => import('../film/WelcomeFilm.tsx')
const WelcomeFilm = lazy(loadWelcomeFilm)

// Matches the letterbox-opening animation in intro.css.
const HANDOVER_MS = 1400

/** Dust in the lamp light over the 404 gate: placed once, drifting by CSS. */
const MOTES = Array.from({ length: 16 }, (_, i) => ({
  x: 38 + ((i * 37) % 26),
  y: 20 + ((i * 53) % 55),
  delay: -((i * 1.7) % 14),
  speed: 12 + ((i * 5) % 9),
}))

const wait = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms))

/**
 * The opening transmission. A single gate (TUNE IN) unlocks sound, then a fixed sequence:
 * the 1961 newsreel, two seconds of silence, June, the title, and the handover.
 */
export function Intro({ roadName, variant, onSound, onDone, onPhase, onPrepareTown, resume }: IntroProps) {
  const [phase, setPhase] = useState<Phase>('gate')
  const started = useRef(false)
  const cancelled = useRef(false)
  const tuneIn = useRef<HTMLButtonElement>(null)
  const filmEnded = useRef<(() => void) | null>(null)
  const onFilmEnded = useCallback(() => filmEnded.current?.(), [])
  const [withSound, setWithSound] = useState(true)
  // The dashboard radio in The Telegram: hidden, showing, or drifted to 40.4.
  const [dial, setDial] = useState<'off' | 'on' | 'tuned'>('off')
  // The hand-over: the letterbox opens and the title fades before the game takes the screen.
  const [leaving, setLeaving] = useState(false)
  const { progress } = useProgress()
  // Loaded and compiled: nothing the film shows will be the GPU's first sight of it.
  const compiled = useWarmProgress()
  // Downloads count for 70%, compiling for 30%: shown as a hairline, never as a wait.
  const readiness = Math.min(1, (progress / 100) * 0.7 + compiled * 0.3)
  // The 404's signal: the opening rehearsed under the gate, then the town loaded behind it. Shown on
  // the telegram as it comes in; it only ever moves forward.
  const roadReady = useRoadReady()
  const townArrived = useTownArrived()
  const signalRaw = roadReady ? 0.5 + (townArrived ? 0.5 : (progress / 100) * 0.45) : (progress / 100) * 0.45
  const [signal, setSignal] = useState(0)
  const clear = variant !== 'lost' || roadReady
  const clearRef = useRef(clear)
  const signalRef = useRef(0)
  const [eta, setEta] = useState<number | null>(null)
  // Receive pressed before the signal was clear: the film starts the moment it is.
  const [pending, setPending] = useState<boolean | null>(null)
  const [holding, setHolding] = useState(false)
  // The 404 gate: how close the figure down the street has come, the lamp's legal blinks, and
  // the countdown that receives the telegram anyway for a visitor who never clicks.
  const [step, setStep] = useState(0)
  // The things in the street the visitor has looked at, and whether the figure is (for now) gone.
  const [seen, setSeen] = useState<string[]>([])
  const [figureGone, setFigureGone] = useState(false)
  // The spot the headlight is holding, and the timer that lets it go.
  const [looking, setLooking] = useState<string | null>(null)
  const held = useRef(0)
  // The 404 gate's own night, once the visitor asks for sound: wind, a low drone, the 17:17 clock.
  const [gateSoundOn, setGateSoundOn] = useState(false)
  const gateSound = useRef(false)
  const gateBed = useRef<Loop[]>([])
  const stopGateBed = (seconds: number): void => {
    for (const loop of gateBed.current) loop.stop(seconds)
    gateBed.current = []
    synth.heartbeat(false)
  }
  const toggleGateSound = (): void => {
    const on = !gateSound.current
    gateSound.current = on
    setGateSoundOn(on)
    audio.unlock()
    onSound(on)
    if (!on) return stopGateBed(0.6)
    gateBed.current = [
      audio.loop('/audio/world/wind.mp3', { bus: 'ambience', level: 0.32 }),
      audio.loop('/audio/world/drone-night.mp3', { bus: 'music', level: 0.2 }),
      audio.loop('/audio/world/hiss.mp3', { bus: 'ambience', level: 0.05 }),
    ]
    synth.heartbeat(true)
  }
  useEffect(() => () => stopGateBed(0.3), [])
  const [blink, setBlink] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const [keyboard, setKeyboard] = useState(false)
  // The first seconds after tuning in: the needle sweeps with the static and locks.
  const [locking, setLocking] = useState(false)
  const ignite = useRef<(() => void) | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const startRef = useRef<(sound: boolean) => void>(() => undefined)
  // The gate stays a moment after the visitor tunes in, fading out over the first frames of the
  // film: a crossfade, never a cut.
  const [gateOut, setGateOut] = useState(false)
  // The 404's telegram has finished printing: the stamp comes down.
  const [printed, setPrinted] = useState(false)
  const [arrivalPath] = useState(() => readArrivalRoute(window.location.pathname).display)

  // The film's sound, fetched into seekable blobs while the visitor reads the gate.
  useEffect(() => {
    if (variant === 'town' && !resume) {
      void loadWelcomeFilm().catch(() => undefined)
      preloadFilmAudio()
    }
  }, [variant, resume])

  useEffect(() => {
    // Reset on every mount: StrictMode mounts twice, and the first cleanup must not cancel the real run.
    cancelled.current = false
    tuneIn.current?.focus()
    return () => {
      cancelled.current = true
      window.clearTimeout(held.current)
      voice.stop()
    }
  }, [])

  useEffect(() => onPhase(phase), [phase, onPhase])

  // Read by the half-second tick below; never a render per loaded file.
  const rawRef = useRef(0)
  useEffect(() => {
    clearRef.current = clear
    rawRef.current = signalRaw
  })

  // The town follows the road: it loads behind the gate once the opening is ready, not during the film.
  useEffect(() => {
    if (variant === 'lost' && roadReady) onPrepareTown()
  }, [variant, roadReady, onPrepareTown])

  // Time left, from this device's own pace over the last few seconds: never a promise made up front.
  useEffect(() => {
    if (variant !== 'lost' || phase !== 'gate') return
    const samples: { t: number; p: number }[] = []
    const timer = window.setInterval(() => {
      const now = performance.now()
      signalRef.current = Math.max(signalRef.current, Math.min(1, rawRef.current))
      setSignal(signalRef.current)
      samples.push({ t: now, p: signalRef.current })
      while (samples.length > 1 && now - samples[0]!.t > 4000) samples.shift()
      const first = samples[0]!
      const rate = (signalRef.current - first.p) / ((now - first.t) / 1000)
      setEta(signalRef.current < 0.99 && samples.length > 3 && rate > 0.004 ? Math.max(1, Math.ceil((1 - signalRef.current) / rate)) : null)
    }, 500)
    return () => window.clearInterval(timer)
  }, [variant, phase])

  // A Receive that came early: start as soon as the signal is clear, or after 8 seconds regardless.
  useEffect(() => {
    if (pending === null) return
    if (clear) {
      startRef.current(pending)
      return
    }
    const timer = window.setTimeout(() => startRef.current(pending), 8000)
    return () => window.clearTimeout(timer)
  }, [pending, clear])

  // The gate sits below the page's top bar, which wraps to several lines on a phone.
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.help-bar, .town-bar')
    if (!bar) return
    const observer = new ResizeObserver(() => document.documentElement.style.setProperty('--bar-height', `${bar.offsetHeight}px`))
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  // The figure in the ruined street never moves while watched: only while the tab is hidden, or
  // during the lamp's brief blinks, is it somewhere nearer.
  useEffect(() => {
    if (phase !== 'gate') return
    const lost = variant === 'lost'
    const nearer = (): void => {
      setStep((s) => Math.min(3, s + 1))
      setFigureGone(false)
    }
    const onVisibility = (): void => {
      if (document.hidden) nearer()
    }
    document.addEventListener('visibilitychange', onVisibility)
    const onKey = (): void => setKeyboard(true)
    window.addEventListener('keydown', onKey, { once: true })
    // Any touch of the page counts as the gesture browsers require, so a film that starts by itself
    // can start with its sound. Nothing plays until the film does.
    const allow = (): void => audio.unlock()
    window.addEventListener('pointerdown', allow, { once: true })
    window.addEventListener('keydown', allow, { once: true })
    let timer = 0
    if (lost && !reducedMotion()) {
      const flicker = (): void => {
        setBlink(true)
        nearer()
        window.setTimeout(() => setBlink(false), 130)
        timer = window.setTimeout(flicker, 7000 + Math.random() * 3000)
      }
      timer = window.setTimeout(flicker, 6500)
    }
    // The headlight beam follows the pointer across the street (one write per frame at most).
    let frame = 0
    const onMove = (event: PointerEvent): void => {
      // While a looked-at spot holds the headlight, the pointer doesn't steal it back.
      if (frame || held.current) return
      const { clientX, clientY } = event
      frame = requestAnimationFrame(() => {
        frame = 0
        const el = root.current
        if (!el) return
        el.style.setProperty('--bx', `${clientX}px`)
        el.style.setProperty('--by', `${clientY}px`)
        el.style.setProperty('--tx', `${(clientX / window.innerWidth - 0.5) * 2}`)
        el.style.setProperty('--ty', `${(clientY / window.innerHeight - 0.5) * 2}`)
      })
    }
    window.addEventListener('pointermove', onMove)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', allow)
      window.removeEventListener('keydown', allow)
      window.removeEventListener('pointermove', onMove)
      window.clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
  }, [phase, variant])

  // Nobody clicked: after a while the film starts anyway, silently, with captions. Never while the
  // visitor is reading or using the page's top bar, never under reduced motion, and never over a
  // saved run, which waits for its owner's choice (Continue or Start again).
  const hasSave = Boolean(resume)
  useEffect(() => {
    if (phase !== 'gate' || hasSave || reducedMotion()) return
    let left = GATE.idleSeconds + GATE.countSeconds
    const timer = window.setInterval(() => {
      if (document.hidden) return
      // Reading the top bar or writing a reply to the telegram holds the countdown.
      const busy = [...document.querySelectorAll('.help-bar, .town-bar, .slip-reply')].some((el) => el.matches(':hover, :focus-within'))
      if (busy) {
        left = GATE.idleSeconds + GATE.countSeconds
        setCountdown(null)
        return
      }
      // The countdown never starts before the signal is clear.
      if (!clearRef.current && left <= GATE.countSeconds + 1) return
      left--
      if (left <= GATE.countSeconds) setCountdown(Math.max(0, left))
      if (left <= 0) {
        window.clearInterval(timer)
        // The film always asks for sound; if the browser still won't allow it (nobody has touched
        // the page yet), the Sound on button stays in the corner for one tap.
        startRef.current(true)
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [phase, hasSave])

  // The dark driver's seat: any key, click or tap turns the key.
  useEffect(() => {
    if (phase !== 'ignition') return
    const turn = (event: Event): void => {
      if (event instanceof KeyboardEvent && (event.ctrlKey || event.metaKey || event.altKey || event.key === 'Tab')) return
      if (event.target instanceof Element && event.target.closest('.help-bar')) return
      ignite.current?.()
    }
    window.addEventListener('keydown', turn)
    window.addEventListener('pointerdown', turn)
    return () => {
      window.removeEventListener('keydown', turn)
      window.removeEventListener('pointerdown', turn)
    }
  }, [phase])

  /** Resolves when the town is compiled, or after `cap` ms regardless: nothing ever waits forever. */
  const untilWarm = (cap: number): Promise<void> =>
    new Promise((resolve) => {
      if (warmup.done) return resolve()
      const timer = window.setTimeout(() => {
        // Out of patience: start drawing now; the rest compiles in the background.
        warmup.release()
        done()
      }, cap)
      const stop = warmup.subscribe(() => warmup.done && done())
      function done(): void {
        window.clearTimeout(timer)
        stop()
        resolve()
      }
    })

  const finish = async (): Promise<void> => {
    if (cancelled.current) return
    cancelled.current = true
    if (variant === 'lost') {
      film.active = false
      film.figure = null
      film.headlights = 0
      teleport(END.x, END.z, END.heading)
      onPrepareTown()
      setPhase('handoff')
    }
    // Skipped before the town is ready: hold on the film's last beat, compiling flat out.
    if (!warmup.done) {
      setHolding(true)
      await untilWarm(6000)
      setHolding(false)
    }
    voice.stop()
    if (variant === 'lost') {
      // A white bloom of headlight, then the dark driver's seat: the engine is dead until the
      // visitor turns the key. One input, and the car is theirs.
      film.headlights = 0
      setPhase('ignition')
      await new Promise<void>((resolve) => {
        ignite.current = resolve
      })
      ignite.current = null
      synth.crank()
      ;[0.7, 0, 0.3, 1].forEach((level, i) => window.setTimeout(() => (film.headlights = level), 650 + i * 110))
      await wait(1100)
      film.headlights = 1
    }
    setLeaving(true)
    window.setTimeout(() => {
      setPhase('done')
      onDone()
    }, HANDOVER_MS)
  }

  const start = async (sound: boolean, continuing = false): Promise<void> => {
    if (started.current) return
    started.current = true
    // The one user gesture: the AudioContext must be created and resumed right here.
    audio.unlock()
    // The gate's night slips away under the film's first seconds: a crossfade, never a cut.
    stopGateBed(1.4)
    setGateOut(true)
    window.setTimeout(() => setGateOut(false), 900)
    onSound(sound)
    if (sound) {
      soundscape.tuneIn()
      synth.calibrate()
    }
    // Asked for sound, but the browser hasn't allowed it yet: offer the Sound on button instead.
    setWithSound(sound && audio.context?.state === 'running')
    window.setTimeout(() => setWithSound(sound && audio.context?.state === 'running'), 400)
    setLocking(true)
    window.setTimeout(() => setLocking(false), 2600)
    const step = async (next: Phase, action: () => Promise<void>): Promise<boolean> => {
      if (cancelled.current) return false
      setPhase(next)
      await action()
      return !cancelled.current
    }
    if (variant === 'lost') {
      await playTelegram()
      return
    }
    // Continuing a saved run: no film, just the town's name, then the road.
    if (continuing) {
      resume?.onContinue()
      await untilWarm(10000)
      if (!(await step('title', async () => {
        soundscape.jingle()
        voice.caption(SOUND_CAPTIONS.jingle, 2200)
        await wait(2200)
      }))) return
      void finish()
      return
    }
    // The homepage: the title sequence film, then the live town and its name.
    preloadFilmAudio()
    freezeFilmAudio()
    if (!(await step('film', () => new Promise<void>((resolve) => {
      filmEnded.current = resolve
    })))) return
    // The film's last frame stays up until the town is ready to be dissolved into.
    await untilWarm(10000)
    if (!(await step('title', async () => {
      soundscape.jingle()
      voice.caption(SOUND_CAPTIONS.jingle, 1800)
      await wait(1800)
      await voice.play('N1')
      await voice.play('N2')
    }))) return
    void finish()
  }

  /**
   * The Telegram, cue by cue. Every cue is timed from the film's one clock (film.startedAt), the
   * same clock the car, the camera and the set read, so picture and sound never drift apart.
   */
  const playTelegram = async (): Promise<void> => {
    film.rehearsal = false
    film.figure = null
    film.startedAt = performance.now()
    film.active = true
    film.headlights = 1
    film.figure = null
    const telegraph = (level: number): void => void audio.play('/audio/world/telegraph.mp3', 'effects', level)
    const cue = async (seconds: number, action: () => void): Promise<boolean> => {
      await wait(Math.max(0, film.startedAt + seconds * 1000 - performance.now()))
      if (cancelled.current) return false
      action()
      return true
    }
    // Ahead of the stopped car, at the edge of the headlights, facing the town; then at the window.
    const ahead = { x: END.x - 11, z: END.z + 1.5, yaw: -Math.PI / 2 }
    const window_ = { x: END.x, z: END.z + 1.7, yaw: Math.PI }
    setPhase('telegram')
    telegraph(0.6)
    // Only the road and Cadillac are needed for the first shot.
    if (!(await cue(T.drive - 0.1, () => undefined))) return
    if (!roadOpening.ready) {
      const held = performance.now()
      setHolding(true)
      await roadOpening.wait(4000)
      setHolding(false)
      if (cancelled.current) return
      film.startedAt += performance.now() - held
    }
    if (!(await cue(T.drive, () => setPhase('drive')))) return
    // Begin the town after the first shot, while the visitor is still on the interstate.
    if (!(await cue(T.drive + 7, onPrepareTown))) return
    if (!(await cue(T.radio - 1.5, () => voice.caption(SOUND_CAPTIONS.radio, 1400)))) return
    if (!(await cue(T.radio - 0.6, () => setDial('on')))) return
    if (!(await cue(T.radio, () => {
      setDial('tuned')
      void voice.play('J1')
    }))) return
    if (!(await cue(T.stopped, () => {
      // The riser slams into absolute zero as the lights die.
      audio.vacuum(1.6)
      film.headlights = 0
      setDial('off')
      voice.caption(SOUND_CAPTIONS.engine, 1500)
    }))) return
    if (!(await cue(T.figure, () => {
      film.headlights = 1
      film.figure = ahead
    }))) return
    if (!(await cue(T.figure + 0.9, () => {
      film.headlights = 0
      film.figure = null
    }))) return
    if (!(await cue(T.figure + 1.2, () => voice.caption(SOUND_CAPTIONS.footsteps, 1800)))) return
    if (!(await cue(T.ending, () => {
      setPhase('ending')
      telegraph(0.45)
    }))) return
    if (!(await cue(T.window - 1.8, () => audio.vacuum(1.8)))) return
    if (!(await cue(T.window, () => {
      film.headlights = 1
      film.figure = window_
      setPhase('window')
      synth.tap()
      voice.caption(SOUND_CAPTIONS.window, 1500)
    }))) return
    if (!(await cue(T.done - 0.35, () => setPhase('blink')))) return
    if (!(await cue(T.done, () => {
      film.figure = null
    }))) return
    void finish()
  }

  useEffect(() => {
    startRef.current = (sound) => void start(sound)
  })

  /** Receive, or wait for the signal: an early press shows the hold and starts the film when clear. */
  const receive = (sound: boolean): void => {
    if (!clear) {
      setPending(sound)
      return
    }
    void start(sound, Boolean(resume))
  }

  if (phase === 'done') return null

  const scene = variant === 'lost' ? 'ruin' : 'town'
  // Each frame fades up once decoded, over the tiny one the page shell painted: nothing pops in.
  const loaded = (event: SyntheticEvent<HTMLImageElement>): void => event.currentTarget.classList.add('is-loaded')

  const turnOnSound = (): void => {
    audio.unlock()
    onSound(true)
    setWithSound(true)
  }

  return (
    <div ref={root} className={`intro intro--${phase}${looking ? ' is-looking' : ''}${leaving ? ' intro--leaving' : ''}${keyboard ? ' is-keyboard' : ''}`}>
      {(phase === 'gate' || gateOut) && (
        // The town behind the gate, out of focus until the visitor reaches for the dial: at golden
        // hour on the homepage, ruined and dark behind the 404's telegram.
        <div className={`ruin ruin--${variant === 'lost' ? 'lost' : 'town'}${phase !== 'gate' ? ' is-out' : ''}`} aria-hidden="true">
          <img className="ruin__layer ruin__layer--blur" onLoad={loaded} src={`/gate/${scene}-blur.webp`} alt="" decoding="async" fetchPriority="low" />
          <img className="ruin__layer ruin__layer--beam" onLoad={loaded} src={`/gate/${scene}.webp`} alt="" decoding="async" fetchPriority="low" />
          <img className="ruin__layer ruin__layer--sharp" onLoad={loaded} src={`/gate/${scene}.webp`} alt="" decoding="async" fetchPriority="low" />
          {variant === 'lost' && (
            // Pinned to the picture: the stage crops and drifts exactly like the frames above.
            <span className="ruin__stage">
              <span className="ruin__map">
                {GATE.spots.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    className={`spot${seen.includes(spot.id) ? ' is-seen' : ''}`}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    aria-label={spot.label}
                    onClick={(event) => {
                      // The headlight swings onto what the visitor looked at and holds it, sharp.
                      const box = event.currentTarget.getBoundingClientRect()
                      root.current?.style.setProperty('--bx', `${box.left + box.width / 2}px`)
                      root.current?.style.setProperty('--by', `${box.top + box.height / 2}px`)
                      window.clearTimeout(held.current)
                      held.current = window.setTimeout(() => {
                        held.current = 0
                        setLooking(null)
                      }, 5200)
                      setLooking(spot.id)
                      setSeen((list) => (list.includes(spot.id) ? list : [...list, spot.id]))
                      if (spot.id === 'lamp') {
                        setBlink(true)
                        window.setTimeout(() => setBlink(false), 160)
                        window.setTimeout(() => setBlink(true), 320)
                        window.setTimeout(() => setBlink(false), 420)
                      }
                    }}
                  >
                    <span className="spot__label">{spot.label}</span>
                    {looking === spot.id && (
                      <span className={`spot__note${spot.x < 50 ? ' spot__note--left' : ''}`} role="status">
                        {spot.caption}
                      </span>
                    )}
                  </button>
                ))}
              </span>
            </span>
          )}
          {variant === 'lost' && <svg className={`ruin__figure${figureGone ? ' is-gone' : ''}`} data-step={step} viewBox="0 0 40 110" role="img" aria-label="Someone standing in the street" onClick={() => {
            setFigureGone(true)
            voice.caption(GATE.figureGone, 3600)
          }}>
            <ellipse cx="20" cy="14" rx="11" ry="2.2" fill="#050404" />
            <path d="M13 14 L14 5 Q20 3 26 5 L27 14 Z" fill="#050404" />
            <ellipse cx="20" cy="19.5" rx="5" ry="6" fill="#cfc8b8" opacity="0.55" />
            <path d="M20 25 C12 25 8 29 7 36 L5 70 L10 72 L12 50 L13 80 L27 80 L28 50 L30 72 L35 70 L33 36 C32 29 28 25 20 25 Z" fill="#050404" />
            <path d="M14 80 L14 106 L19 106 L20 84 L21 106 L26 106 L26 80 Z" fill="#050404" />
          </svg>}
          {variant === 'lost' && <MileMarker />}
          <i className="ruin__lamp" />
          {variant === 'lost' && (
            <span className="ruin__motes">
              {MOTES.map((mote, i) => (
                <i key={i} style={{ left: `${mote.x}%`, top: `${mote.y}%`, animationDelay: `${mote.delay}s`, animationDuration: `${mote.speed}s` }} />
              ))}
            </span>
          )}
          <i className="ruin__fog" />
          <i className="ruin__fog ruin__fog--far" />
          <i className="ruin__vignette" />
          <i className={`ruin__dark${blink ? ' is-on' : ''}`} />
          <i className="ruin__bar ruin__bar--top" />
          <i className="ruin__bar ruin__bar--bottom" />
        </div>
      )}
      {phase === 'gate' && variant === 'lost' && (
        <button type="button" className="gate-sound" aria-pressed={gateSoundOn} onClick={toggleGateSound}>
          <i className="gate-sound__bars" aria-hidden="true">
            <b />
            <b />
            <b />
          </i>
          <span className="gate-sound__text">{gateSoundOn ? GATE.soundIsOn : GATE.soundIsOff}</span>
        </button>
      )}
      {variant === 'lost' && (phase === 'gate' || gateOut) && <RouteStrip road={arrivalPath} out={phase !== 'gate'} />}
      {(phase === 'gate' || gateOut) && <GateClock stopped={variant === 'lost'} out={phase !== 'gate'} />}
      {(phase === 'gate' || gateOut) && (
        <div className={`gate gate--${variant === 'lost' ? 'slip' : 'radio'}${phase !== 'gate' ? ' is-out' : ''}`} inert={phase !== 'gate'}>
          {variant === 'lost' ? (
            // The 404: a telegram that could not be delivered.
            <div className="slip-hold">
              <div className={`slip${printed ? ' is-printed' : ''}`}>
                <header className="slip__mast">
                  <span className="slip__brand">Western Union</span>
                  <span className="slip__kind">Telegram</span>
                </header>
                <dl className="slip__fields">
                  <div>
                    <dt>No.</dt>
                    <dd>404</dd>
                  </div>
                  <div>
                    <dt>Filed</dt>
                    <dd>17 Nov 1961 · 17:17</dd>
                  </div>
                  <div className="slip__wide">
                    <dt>To</dt>
                    <dd className="slip__to">{arrivalPath}</dd>
                  </div>
                  <div className="slip__wide">
                    <dt>From</dt>
                    <dd>Hollow Mile · Mile 404 · Rt 66</dd>
                  </div>
                </dl>
                <p className="slip__body">
                  <Teleprinter text={GATE.message(roadName, frequencyFor(roadName).toFixed(1)) + (seen.length >= GATE.spots.length ? GATE.allSeen : '')} delay={900} onDone={() => setPrinted(true)} />
                </p>
                <Reply road={roadName} ready={printed} />
                <p className="slip__stamp" aria-hidden="true">
                  Undeliverable
                </p>
                <p className="slip__note">{SCARE_WARNING}</p>
                <p className={`slip__signal${clear ? ' is-clear' : ''}`} aria-hidden="true">
                  {clear
                    ? GATE.signal.clear
                    : pending !== null
                      ? GATE.signal.hold
                      : GATE.signal.receiving(Math.round(signal * 100), eta)}
                  <i className="slip__signal-bar" style={{ transform: `scaleX(${clear ? 1 : signal})` }} />
                </p>
                <p className="visually-hidden" role="status">{clear ? GATE.signal.clear : ''}</p>
                <i className="slip__tear" style={{ transform: `scaleX(${readiness})` }} aria-hidden="true" />
              </div>
              {/* The teleprinter's tape, still feeding out from under the slip. */}
              <div className="tape" aria-hidden="true">
                <p className="tape__run">
                  <span>{GATE.tape}</span>
                  <span>{GATE.tape}</span>
                </p>
              </div>
            </div>
          ) : (
            // The homepage: the town's name over a radio dial.
            <>
              <h2 className="gate__title gate__title--window">Hollow Mile</h2>
              <p className="intro__kicker">Mile 404 · Interstate 40 · Closed since 1961</p>
            </>
          )}
          <button
            ref={tuneIn}
            type="button"
            className="intro__tune gate__dial"
            onPointerUp={(event) => {
              if (event.pointerType === 'touch') receive(true)
            }}
            onClick={() => receive(true)}
          >
            {variant !== 'lost' && (
              <span className="gate__scale" aria-hidden="true">
                {Array.from({ length: 21 }, (_, i) => (
                  <b key={i} className={i === 12 ? 'is-worn' : i % 5 === 0 ? 'is-major' : ''} style={{ animationDelay: `${0.6 + i * 0.03}s` }} />
                ))}
                <em className="gate__needle" />
                <u className="gate__fill" style={{ transform: `scaleX(${readiness})` }} />
              </span>
            )}
            {variant === 'lost' && <i className="gate__morse" aria-hidden="true" />}
            <span className="gate__go">
              <svg className="gate__play" viewBox="0 0 10 12" aria-hidden="true">
                <path d="M0 0 L10 6 L0 12 Z" fill="currentColor" />
              </svg>
              <span className="gate__label">{variant === 'lost' ? 'Receive' : resume ? `Continue · ${resume.label}` : 'Tune in · 40.4'}</span>
            </span>
          </button>
          <p className={`gate__waiting${countdown !== null ? ' is-counting' : ''}`} role="status">
            {countdown !== null
              ? variant === 'lost'
                ? GATE.counting(countdown)
                : GATE.startingIn(countdown)
              : GATE.hint[variant === 'lost' ? 'lost' : resume ? 'resume' : 'town']}
            {countdown === null && <span className="gate__key"> · {GATE.key}</span>}
          </p>
          {resume && (
            <p className="intro__small">
              Or{' '}
              <button
                type="button"
                onClick={() => {
                  resume.onRestart()
                  void start(true)
                }}
              >
                start again
              </button>{' '}
              from the film.
            </p>
          )}
          <p className="intro__small">
            Best with sound. Or <button type="button" onClick={() => receive(false)}>watch silently</button>, with captions.
          </p>
        </div>
      )}
      {holding && (
        <p className="intro__hold" role="status">
          {variant === 'lost' ? 'STAND BY STOP' : 'Tuning the town in…'}
        </p>
      )}
      {phase === 'film' && (
        <div className="intro__film">
          {/* Projected smaller than the screen, the newsreel opens out to full frame as it becomes the town. */}
          <div className="film-frame">
            <Suspense fallback={null}><WelcomeFilm muted={!withSound} onEnded={onFilmEnded} /></Suspense>
          </div>
        </div>
      )}
      {phase === 'telegram' && <Telegram lines={firstTelegram()} />}
      {phase === 'ending' && <Telegram lines={secondTelegram(roadName)} />}
      {phase === 'drive' && dial !== 'off' && (
        <div className="film-dial" data-tuned={dial === 'tuned'} aria-hidden="true">
          <span className="film-dial__needle" />
          <p className="film-dial__label">WHM 40.4</p>
        </div>
      )}
      {phase === 'newsreel' &&
        (variant === 'lost' ? (
          <p className="intro__warning">You were never supposed to see this.</p>
        ) : (
          <p className="intro__card">Interstate 40 · Grand opening · 17 November 1961</p>
        ))}
      {phase === 'title' &&
        (variant === 'lost' ? (
          <div className="intro__title intro__title--lost">
            <p>404</p>
            <p className="intro__pop">{roadName} does not exist. It never did.</p>
          </div>
        ) : (
          <div className="intro__title">
            <p>Hollow Mile</p>
            <p className="intro__pop">Pop. 1,214 · You are here</p>
          </div>
        ))}
      {locking && <i className="intro__lock" aria-hidden="true" />}
      {phase === 'ignition' && (
        <div className="ignition">
          <i className="ignition__bloom" aria-hidden="true" />
          <button type="button" className="ignition__key" onClick={() => ignite.current?.()} autoFocus>
            {GATE.ignition}
          </button>
        </div>
      )}
      {!withSound && phase !== 'gate' && phase !== 'ignition' && !leaving && (
        <button type="button" className="intro__sound" onClick={turnOnSound}>
          {GATE.soundOn}
        </button>
      )}
      {phase !== 'gate' && phase !== 'ignition' && !leaving && (
        <button type="button" className="intro__skip" onClick={() => void finish()}>
          Skip intro
        </button>
      )}
    </div>
  )
}

export type { Phase as IntroPhase }
