import { useProgress } from '@react-three/drei'
import { useWarm } from '../world/warmState.ts'
import { Player, type PlayerRef } from '@remotion/player'
import { useEffect, useRef, useState } from 'react'
import { audio } from '../audio/engine.ts'
import { soundscape } from '../audio/soundscape.ts'
import { voice } from '../audio/voice.ts'
import { LOST_DURATION, LOST_FPS, LostSequence } from '../film/LostSequence.tsx'
import { DURATION, FPS, TitleSequence } from '../film/TitleSequence.tsx'
import './intro.css'

type Phase = 'gate' | 'film' | 'newsreel' | 'silence' | 'june' | 'title' | 'done'

interface IntroProps {
  readonly roadName: string
  /** The path the visitor typed, shown in the 404 film's address bar. */
  readonly path?: string
  /** 'town' for the homepage; 'lost' when the visitor came in on a road that doesn't exist. */
  readonly variant: 'town' | 'lost'
  readonly onSound: (on: boolean) => void
  readonly onDone: () => void
  /** Lets the stage grade the world in black and white during the 1961 newsreel. */
  readonly onPhase: (phase: Phase) => void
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
export function Intro({ roadName, path = '/', variant, onSound, onDone, onPhase }: IntroProps) {
  const [phase, setPhase] = useState<Phase>('gate')
  const cancelled = useRef(false)
  const tuneIn = useRef<HTMLButtonElement>(null)
  const player = useRef<PlayerRef>(null)
  const filmEnded = useRef<(() => void) | null>(null)
  const [withSound, setWithSound] = useState(true)
  // The hand-over: the letterbox opens and the title fades before the game takes the screen.
  const [leaving, setLeaving] = useState(false)
  const { progress } = useProgress()
  // Loaded and compiled: nothing the film shows will be the GPU's first sight of it.
  const warm = useWarm()
  const loaded = progress >= 100 && warm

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

  const finish = (): void => {
    if (cancelled.current) return
    cancelled.current = true
    voice.stop()
    setLeaving(true)
    window.setTimeout(() => {
      setPhase('done')
      onDone()
    }, HANDOVER_MS)
  }

  const start = async (sound: boolean): Promise<void> => {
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
      // Somewhere nobody was meant to reach: the visitor's own URL, a road off the map, then the graves.
      if (!(await step('film', () => new Promise<void>((resolve) => {
        filmEnded.current = resolve
      })))) return
      if (!(await step('title', async () => {
        await wait(2500)
        await voice.play('N2')
      }))) return
      finish()
      return
    }
    // The homepage: the title sequence film, then the live town and its name.
    if (!(await step('film', () => new Promise<void>((resolve) => {
      filmEnded.current = resolve
    })))) return
    if (!(await step('title', async () => {
      soundscape.jingle()
      await wait(1800)
      await voice.play('N1')
      await voice.play('N2')
    }))) return
    finish()
  }

  if (phase === 'done') return null

  return (
    <div className={`intro intro--${phase}${leaving ? ' intro--leaving' : ''}`}>
      {phase === 'gate' && (
        <div className="intro__gate">
          <p className="intro__kicker">
            {variant === 'lost' ? `404 · ${roadName} does not exist` : 'Mile 404 · Interstate 40 · Closed since 1961'}
          </p>
          {loaded ? (
            <>
              <button ref={tuneIn} type="button" className="intro__tune" onClick={() => void start(true)}>
                <span aria-hidden="true">📻</span> Tune in
              </button>
              <p className="intro__small">
                Sound on. Or <button type="button" onClick={() => void start(false)}>watch silently</button> with captions.
              </p>
            </>
          ) : (
            <p className="intro__tuning" role="status">Tuning in…</p>
          )}
        </div>
      )}
      {phase === 'film' && (
        <div className="intro__film">
          {variant === 'lost' ? (
            <Player
              ref={player}
              component={LostSequence}
              inputProps={{ path, road: roadName }}
              durationInFrames={LOST_DURATION}
              fps={LOST_FPS}
              {...PLAYER_SETTINGS}
              initiallyMuted={!withSound}
            />
          ) : (
            <Player
              ref={player}
              component={TitleSequence}
              durationInFrames={DURATION}
              fps={FPS}
              {...PLAYER_SETTINGS}
              initiallyMuted={!withSound}
            />
          )}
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
        <button type="button" className="intro__skip" onClick={finish}>
          Skip intro
        </button>
      )}
    </div>
  )
}

export type { Phase as IntroPhase }
