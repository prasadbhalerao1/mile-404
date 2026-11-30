import { useEffect, useState } from 'react'
import { audio } from '../audio/engine.ts'
import { isTouch } from './pointer.ts'
import type { Stop } from '../world/town.ts'
import './hud.css'

interface HudProps {
  /** Null hides the clipboard: the 404 has nothing to do but look around. */
  readonly objective: string | null
  readonly stop: Stop | null
  readonly notice: string | null
  readonly soundOn: boolean
  readonly onToggleSound: () => void
  readonly onEnter: () => void
  readonly onControls: () => void
  /** The 404's car radio, when there is one. */
  readonly onRadio?: () => void
}

/** The in-world HUD: the clipboard, the parking prompt, sound and volume. */
export function Hud({ objective, stop, notice, soundOn, onToggleSound, onEnter, onControls, onRadio }: HudProps) {
  const [volume, setVolume] = useState(() => Math.round(audio.masterVolume * 100))
  // The help bar wraps to several lines on a phone: keep the HUD below it, however tall it gets.
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.help-bar, .town-bar')
    if (!bar) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--bar-height', `${bar.offsetHeight}px`))
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="hud">
      {objective && (
        <aside className="hud-clipboard" aria-label="What to do next">
          <span className="hud-clipboard__clip" aria-hidden="true" />
          <p className="hud-clipboard__title">To do</p>
          <p className="hud-clipboard__objective">{objective}</p>
        </aside>
      )}

      <div className="hud-controls">
        {onRadio && (
          <button type="button" className="hud-button hud-button--radio" onClick={onRadio} aria-keyshortcuts="R">
            <span aria-hidden="true">📻</span> Car radio {!isTouch() && <kbd aria-hidden="true">R</kbd>}
          </button>
        )}
        <button type="button" className="hud-button" aria-pressed={soundOn} onClick={onToggleSound} aria-keyshortcuts="M">
          <span aria-hidden="true">{soundOn ? '🔊' : '🔇'}</span> {soundOn ? 'Sound on' : 'Sound off'}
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
        <button type="button" className="hud-button" onClick={onControls} aria-keyshortcuts="?">Controls</button>
      </div>

      <div className="hud-bottom">
        {/* Always mounted, so screen readers announce each new notice. */}
        <p className={notice ? 'hud-notice' : 'visually-hidden'} role="status">
          {notice}
        </p>
        {stop ? (
          <button type="button" className="hud-enter" onClick={onEnter}>
            {stop.label} · {isTouch() ? 'Tap' : <kbd>Enter</kbd>} {stop.place === 'payphone' ? 'to answer' : 'to go inside'}
          </button>
        ) : (
          <p className="hud-hint">{isTouch() ? 'Drag the stick to drive' : 'Drive with the arrow keys or W A S D'}</p>
        )}
      </div>
    </div>
  )
}
