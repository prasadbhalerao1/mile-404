import { useProgress } from '@react-three/drei'
import { useWarmProgress, warmup } from '../world/warmState.ts'
import { Player, type PlayerRef } from '@remotion/player'
import { useEffect, useRef, useState } from 'react'
import { audio } from '../audio/engine.ts'
import { soundscape } from '../audio/soundscape.ts'
import { voice } from '../audio/voice.ts'
import { TELEGRAM_TIMES as T, firstTelegram, secondTelegram } from '../lore/telegram.ts'
import { SCARE_WARNING } from '../lore/scares.ts'
import { END, film } from '../world/film/drive.ts'
import { teleport } from '../world/teleport.ts'
import { Telegram } from './Telegram.tsx'
import { freezeFilmAudio, preloadFilmAudio } from '../film/filmAudio.ts'
import { DURATION, FPS, TitleSequence } from '../film/TitleSequence.tsx'
import './intro.css'

// The homepage plays 'film' then 'title'; a 404 plays The Telegram: 'telegram' → 'drive' → 'ending' → 'window' → 'blink'.
type Phase = 'gate' | 'film' | 'newsreel' | 'silence' | 'june' | 'title' | 'telegram' | 'drive' | 'ending' | 'window' | 'blink' | 'done'

interface IntroProps {
  readonly roadName: string
  /** 'town' for the homepage; 'lost' when the visitor came in on a road that doesn't exist. */
  readonly variant: 'town' | 'lost'
  readonly onSound: (on: boolean) => void
  readonly onDone: () => void
  /** Lets the stage grade the world in black and white during the 1961 newsreel. */
  readonly onPhase: (phase: Phase) => void
  /** The homepage only: a run this browser saved, offered as Continue / Start again. */
  readonly resume?: { readonly label: string; readonly onContinue: () => void; readonly onRestart: () => void }
}

const PLAYER_SETTINGS = {
  compositionWidth: 1920,
  compositionHeight: 1080,
  autoPlay: true,
  controls: false,
  clickToPlay: false,
  acknowledgeRemotionLicense: true,
  // The films layer up to six sounds at once (Remotion's default allows five).
  numberOfSharedAudioTags: 8,
  style: { width: '100%', height: '100%' },
} as const

// Matches the letterbox-opening animation in intro.css.
const HANDOVER_MS = 1400

const wait = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms))

/**
 * The opening transmission. A single gate (TUNE IN) unlocks sound, then a fixed sequence:
 * the 1961 newsreel, two seconds of silence, June, the title, and the handover.
 */
export function Intro({ roadName, variant, onSound, onDone, onPhase, resume }: IntroProps) {
  const [phase, setPhase] = useState<Phase>('gate')
  const cancelled = useRef(false)
  const tuneIn = useRef<HTMLButtonElement>(null)
  const player = useRef<PlayerRef>(null)
  const filmEnded = useRef<(() => void) | null>(null)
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
  const [holding, setHolding] = useState(false)

  // The film's sound, fetched into seekable blobs while the visitor reads the gate.
  useEffect(() => {
    if (variant === 'town') preloadFilmAudio()
  }, [variant])

  useEffect(() => {
    // Reset on every mount: StrictMode mounts twice, and the first cleanup must not cancel the real run.
    cancelled.current = false
    tuneIn.current?.focus()
    return () => {
      cancelled.current = true
      voice.stop()
    }
  }, [])

  useEffect(() => onPhase(phase), [phase, onPhase])

  // The films play through Remotion's own audio tags: the master volume and mute reach them here.
  useEffect(() => {
    const apply = (): void => {
      const level = audio.filmLevel
      player.current?.setVolume(Math.max(0.0001, level))
      if (level === 0) player.current?.mute()
      else player.current?.unmute()
    }
    apply()
    return audio.onChange(apply)
  }, [phase])

  useEffect(() => {
    const current = player.current
    if (phase !== 'film' || !current) return
    const ended = (): void => filmEnded.current?.()
    current.addEventListener('ended', ended)
    return () => current.removeEventListener('ended', ended)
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
    // Skipped before the town is ready: hold on the film's last beat, compiling flat out.
    if (!warmup.done) {
      warmup.hurry()
      setHolding(true)
      await untilWarm(6000)
      setHolding(false)
    }
    voice.stop()
    if (film.active) {
      // Skipped or finished: the car is left exactly where play begins, in the lot.
      film.active = false
      film.figure = null
      film.headlights = 1
      teleport(END.x, END.z, END.heading)
    }
    setLeaving(true)
    window.setTimeout(() => {
      setPhase('done')
      onDone()
    }, HANDOVER_MS)
  }

  const start = async (sound: boolean, continuing = false): Promise<void> => {
    // The one user gesture: the AudioContext must be created and resumed right here.
    audio.unlock()
    onSound(sound)
    if (sound) soundscape.tuneIn()
    setWithSound(sound)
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
        await wait(2200)
      }))) return
      void finish()
      return
    }
    // The homepage: the title sequence film, then the live town and its name.
    freezeFilmAudio()
    if (!(await step('film', () => new Promise<void>((resolve) => {
      filmEnded.current = resolve
    })))) return
    // The film's last frame stays up until the town is ready to be dissolved into.
    await untilWarm(10000)
    if (!(await step('title', async () => {
      soundscape.jingle()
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
    // The drive needs the town. If it is not ready, the telegram stands by, in character.
    if (!(await cue(T.drive - 0.1, () => undefined))) return
    if (!warmup.done) {
      const held = performance.now()
      setHolding(true)
      await untilWarm(10000)
      setHolding(false)
      if (cancelled.current) return
      film.startedAt += performance.now() - held
    }
    if (!(await cue(T.drive, () => setPhase('drive')))) return
    if (!(await cue(T.radio - 0.6, () => setDial('on')))) return
    if (!(await cue(T.radio, () => {
      setDial('tuned')
      void voice.play('J1')
    }))) return
    if (!(await cue(T.stopped, () => {
      film.headlights = 0
      setDial('off')
    }))) return
    if (!(await cue(T.figure, () => {
      film.headlights = 1
      film.figure = ahead
    }))) return
    if (!(await cue(T.figure + 0.9, () => {
      film.headlights = 0
      film.figure = null
    }))) return
    if (!(await cue(T.ending, () => {
      setPhase('ending')
      telegraph(0.45)
    }))) return
    if (!(await cue(T.window, () => {
      film.headlights = 1
      film.figure = window_
      setPhase('window')
    }))) return
    if (!(await cue(T.done - 0.35, () => setPhase('blink')))) return
    if (!(await cue(T.done, () => {
      film.figure = null
    }))) return
    void finish()
  }

  if (phase === 'done') return null

  return (
    <div className={`intro intro--${phase}${leaving ? ' intro--leaving' : ''}`}>
      {phase === 'gate' && (
        <div className={`gate gate--${variant === 'lost' ? 'slip' : 'radio'}`}>
          {variant === 'lost' ? (
            // The 404: a telegram that could not be delivered.
            <div className="slip">
              <p className="slip__head">Western Union · Hollow Mile · 17 Nov 1961</p>
              <p className="slip__body">
                404 · <span>{roadName}</span> does not exist
              </p>
              <p className="slip__stamp" aria-hidden="true">
                Undeliverable
              </p>
              <p className="slip__note">{SCARE_WARNING}</p>
              <i className="slip__tear" style={{ transform: `scaleX(${readiness})` }} aria-hidden="true" />
            </div>
          ) : (
            // The homepage: the town's name over a radio dial.
            <>
              <h2 className="gate__title" aria-label="Hollow Mile">
                {'HOLLOW MILE'.split('').map((letter, i) => (
                  <span key={i} aria-hidden="true" style={{ animationDelay: `${0.15 + i * 0.06}s` }}>
                    {letter === ' ' ? ' ' : letter}
                  </span>
                ))}
              </h2>
              <p className="intro__kicker">Mile 404 · Interstate 40 · Closed since 1961</p>
            </>
          )}
          <button ref={tuneIn} type="button" className="intro__tune gate__dial" onClick={() => void start(true, Boolean(resume))}>
            {variant !== 'lost' && (
              <span className="gate__scale" aria-hidden="true">
                {Array.from({ length: 21 }, (_, i) => (
                  <b key={i} className={i === 12 ? 'is-worn' : i % 5 === 0 ? 'is-major' : ''} style={{ animationDelay: `${0.6 + i * 0.03}s` }} />
                ))}
                <em className="gate__needle" />
                <u className="gate__fill" style={{ transform: `scaleX(${readiness})` }} />
              </span>
            )}
            <span className="gate__label">{variant === 'lost' ? 'Receive' : resume ? `Continue · ${resume.label}` : 'Tune in · 40.4'}</span>
          </button>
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
            Sound on. Or <button type="button" onClick={() => void start(false, Boolean(resume))}>watch silently</button> with captions.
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
          <Player
            ref={player}
            component={TitleSequence}
            durationInFrames={DURATION}
            fps={FPS}
            {...PLAYER_SETTINGS}
            initiallyMuted={!withSound}
          />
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
      {phase !== 'gate' && !leaving && (
        <button type="button" className="intro__skip" onClick={() => void finish()}>
          Skip intro
        </button>
      )}
    </div>
  )
}

export type { Phase as IntroPhase }
