import { Player, type PlayerRef } from '@remotion/player'
import { useEffect, useRef } from 'react'
import { audio } from '../audio/engine.ts'
import { voice } from '../audio/voice.ts'
import { FILM_CAPTIONS } from './captions.ts'
import { DURATION, FPS, TitleSequence } from './TitleSequence.tsx'

export default function WelcomeFilm({ muted, onEnded }: { muted: boolean; onEnded: () => void }) {
  const player = useRef<PlayerRef>(null)

  useEffect(() => {
    const current = player.current!
    let next = 0
    const onFrame = (event: { detail: { frame: number } }): void => {
      const cue = FILM_CAPTIONS[next]
      if (!cue || event.detail.frame < cue.from) return
      next++
      if (event.detail.frame < cue.from + cue.frames) {
        voice.caption(cue.text, ((cue.from + cue.frames - event.detail.frame) / FPS) * 1000)
      }
    }
    const volume = (): void => {
      const level = audio.filmLevel
      current.setVolume(Math.max(0.0001, level))
      if (muted || level === 0) current.mute()
      else current.unmute()
    }
    volume()
    const stop = audio.onChange(volume)
    current.addEventListener('ended', onEnded)
    current.addEventListener('frameupdate', onFrame)
    return () => {
      stop()
      current.removeEventListener('ended', onEnded)
      current.removeEventListener('frameupdate', onFrame)
    }
  }, [muted, onEnded])

  return (
    <Player
      ref={player}
      component={TitleSequence}
      durationInFrames={DURATION}
      fps={FPS}
      compositionWidth={1920}
      compositionHeight={1080}
      autoPlay
      controls={false}
      clickToPlay={false}
      acknowledgeRemotionLicense
      numberOfSharedAudioTags={8}
      style={{ width: '100%', height: '100%' }}
      initiallyMuted={muted}
      inputProps={{ burnCaptions: false }}
    />
  )
}
