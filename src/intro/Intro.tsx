import { useProgress } from '@react-three/drei'
import { Player, type PlayerRef } from '@remotion/player'
import { useEffect, useRef, useState } from 'react'
import { voice } from '../audio/voice.ts'
import { DURATION, FPS, TitleSequence } from '../film/TitleSequence.tsx'
import { DialLoader } from './DialLoader.tsx'
import './intro.css'

type Phase = 'gate' | 'film' | 'newsreel' | 'silence' | 'june' | 'title' | 'done'

interface IntroProps {
  readonly roadName: string
  /** 'town' for the homepage; 'lost' when the visitor came in on a road that doesn't exist. */
  readonly variant: 'town' | 'lost'
  readonly onSound: (on: boolean) => void
  readonly onDone: () => void
  /** Lets the stage grade the world in black and white during the 1961 newsreel. */
  readonly onPhase: (phase: Phase) => void
}

const wait = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms))

/**
 * The opening transmission. A single gate (TUNE IN) unlocks sound, then a fixed sequence:
 * the 1961 newsreel, two seconds of silence, June, the title, and the handover.
 */
export function Intro({ roadName, variant, onSound, onDone, onPhase }: IntroProps) {
  const [phase, setPhase] = useState<Phase>('gate')
  const cancelled = useRef(false)
  const tuneIn = useRef<HTMLButtonElement>(null)
  const player = useRef<PlayerRef>(null)
  const filmEnded = useRef<(() => void) | null>(null)
  const [withSound, setWithSound] = useState(true)
  const { progress } = useProgress()
  const loaded = progress >= 100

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

  useEffect(() => {
    const current = player.current
    if (phase !== 'film' || !current) return
    const ended = (): void => filmEnded.current?.()
    current.addEventListener('ended', ended)
    return () => current.removeEventListener('ended', ended)
  }, [phase])

  const finish = (): void => {
    cancelled.current = true
    voice.stop()
    setPhase('done')
    onDone()
  }

  const start = async (sound: boolean): Promise<void> => {
    onSound(sound)
    setWithSound(sound)
    const step = async (next: Phase, action: () => Promise<void>): Promise<boolean> => {
      if (cancelled.current) return false
      setPhase(next)
      await action()
      return !cancelled.current
    }
    if (variant === 'lost') {
      // Somewhere nobody was meant to reach: a warning, silence, June, then the graves.
      if (!(await step('newsreel', () => wait(4200)))) return
      if (!(await step('silence', () => wait(2000)))) return
      if (!(await step('june', () => voice.play('J3')))) return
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
      voice.playEffect('jingle')
      await wait(1800)
      await voice.play('N1')
      await voice.play('N2')
    }))) return
    finish()
  }

  if (phase === 'done') return null

  return (
    <div className={`intro intro--${phase}`}>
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
            <DialLoader />
          )}
        </div>
      )}
      {phase === 'film' && (
        <div className="intro__film">
          <Player
            ref={player}
            component={TitleSequence}
            durationInFrames={DURATION}
            fps={FPS}
            compositionWidth={1920}
            compositionHeight={1080}
            autoPlay
            initiallyMuted={!withSound}
            controls={false}
            clickToPlay={false}
            acknowledgeRemotionLicense
            // The film layers six sounds at its busiest moment (Remotion's default allows five).
            numberOfSharedAudioTags={8}
            style={{ width: '100%', height: '100%' }}
          />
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
      {phase !== 'gate' && (
        <button type="button" className="intro__skip" onClick={finish}>
          Skip intro
        </button>
      )}
    </div>
  )
}

export type { Phase as IntroPhase }
