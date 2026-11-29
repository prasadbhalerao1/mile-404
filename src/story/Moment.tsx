import { useEffect, useRef, type ReactNode } from 'react'
import './moment.css'

interface MomentProps {
  readonly title: string
  readonly kicker: string
  readonly onClose: () => void
  readonly children: ReactNode
}

/**
 * A cinematic story moment: letterbox bars slide in over the town, the scene card sits between them.
 * Keyboard: focus moves inside on open, Escape closes, focus returns to the page afterwards.
 */
export function Moment({ title, kicker, onClose, children }: MomentProps) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    // Focus the scene, not its first action: the key that opened it must not also press a button.
    panel.current?.focus()
    // The town behind the scene card is out of reach until the visitor goes back to the car.
    const behind = [...document.querySelectorAll<HTMLElement>('.hud, .stage-overlay, .stage canvas')]
    for (const element of behind) element.inert = true
    const onKey = (event: KeyboardEvent): void => {
      const target = event.target
      // Escape in a half-written note would throw the note away.
      const drafting = (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) && target.value.trim() !== ''
      if (event.key === 'Escape' && !drafting) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      for (const element of behind) element.inert = false
      // The button that opened the scene may have gone; fall back to the HUD's first control.
      if (previous?.isConnected) previous.focus()
      else window.setTimeout(() => document.querySelector<HTMLElement>('.hud-enter, .hud-button')?.focus(), 0)
    }
  }, [onClose])

  return (
    <div className="moment" role="dialog" aria-modal="true" aria-labelledby="moment-title">
      <div className="moment__bar moment__bar--top" aria-hidden="true" />
      <div className="moment__panel" ref={panel} tabIndex={-1}>
        <p className="moment__kicker">{kicker}</p>
        <h2 className="moment__title" id="moment-title">
          {title}
        </h2>
        <div className="moment__body">{children}</div>
        <button type="button" className="moment__leave" onClick={onClose}>
          Back to the car <span aria-hidden="true">(Esc)</span>
        </button>
      </div>
      <div className="moment__bar moment__bar--bottom" aria-hidden="true" />
    </div>
  )
}
