import { useState, type ReactNode } from 'react'
import { voice } from '../../../audio/voice.ts'
import './lever.css'

interface LeverProps {
  /** What the visitor sees before touching anything. */
  readonly scene: ReactNode
  /** The control's name, e.g. "power lever". */
  readonly control: string
  /** What happens once it is pulled. */
  readonly after: ReactNode
  /** False while something else must be done first (the lever is there, but won't move). */
  readonly ready?: boolean
  readonly locked?: ReactNode
  readonly onPulled: () => void
}

/** One heavy switch, pulled once. Every mission ends with one, so they all feel the same in the hand. */
export function Lever({ scene, control, after, ready = true, locked, onPulled }: LeverProps) {
  const [pulled, setPulled] = useState(false)
  const pull = (): void => {
    if (pulled || !ready) return
    setPulled(true)
    voice.playEffect('hit-metal', 0.9)
    onPulled()
  }
  return (
    <>
      {scene}
      <div className="lever" data-pulled={pulled}>
        <span className="lever__slot" aria-hidden="true">
          <span className="lever__arm" />
        </span>
        <button type="button" className="action lever__button" onClick={pull} disabled={pulled || !ready} aria-pressed={pulled}>
          {pulled ? `The ${control} is down` : `Pull the ${control}`}
        </button>
      </div>
      {!ready && locked && <p className="lever__locked">{locked}</p>}
      {pulled && (
        <div className="found" role="status">
          {after}
        </div>
      )}
    </>
  )
}
