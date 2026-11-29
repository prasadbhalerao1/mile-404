import { useState } from 'react'
import { audio } from '../audio/engine.ts'
import { isTouch } from './pointer.ts'
import type { Stop } from '../world/town.ts'
import './hud.css'

interface HudProps {
  readonly objective: string
  readonly stop: Stop | null
  readonly notice: string | null
  readonly soundOn: boolean
  readonly onToggleSound: () => void
  readonly onEnter: () => void
  readonly onRadio: () => void
}

/** The in-world HUD: June's clipboard, the parking prompt, captions and the radio. */
export function Hud({ objective, stop, notice, soundOn, onToggleSound, onEnter, onRadio }: HudProps) {
  const [volume, setVolume] = useState(() => Math.round(audio.masterVolume * 100))
  return (
    <div className="hud">
      <aside className="hud-clipboard" aria-label="What to do next">
        <span className="hud-clipboard__clip" aria-hidden="true" />
        <p className="hud-clipboard__title">To do</p>
        <p className="hud-clipboard__objective">{objective}</p>
      </aside>

      <div className="hud-controls">
        <button type="button" className="hud-button" onClick={onRadio}>
          📻 Radio <kbd>T</kbd>
        </button>
        <button type="button" className="hud-button" aria-pressed={soundOn} onClick={onToggleSound}>
          {soundOn ? '🔊 Sound on' : '🔇 Sound off'}
        </button>
        <label className="hud-volume">
          <span className="hud-volume__label">Volume</span>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            disabled={!soundOn}
            onChange={(event) => {
              const next = Number(event.target.value)
              setVolume(next)
              audio.setVolume(next / 100)
            }}
          />
        </label>
      </div>

      <div className="hud-bottom">
        {/* Always mounted, so screen readers announce each new notice. */}
        <p className={notice ? 'hud-notice' : 'visually-hidden'} role="status">
          {notice}
        </p>
        {stop ? (
          <button type="button" className="hud-enter" onClick={onEnter}>
            {stop.label} · <kbd>Enter</kbd> {stop.place === 'payphone' ? 'to answer' : 'to go inside'}
          </button>
        ) : (
          <p className="hud-hint">{isTouch() ? 'Drag the stick to drive' : 'Drive with the arrow keys or W A S D'}</p>
        )}
      </div>
    </div>
  )
}
