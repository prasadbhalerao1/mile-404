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
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus?.()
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
