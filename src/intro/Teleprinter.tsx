import { useEffect, useState } from 'react'
import { reducedMotion } from '../world/haunt/scares.ts'

/**
 * Text arriving the way a teleprinter prints it: a character at a time, with a short hesitation at
 * each word. Screen readers get the whole line at once; reduced motion shows it printed.
 */
export function Teleprinter({ text, delay = 0, onDone }: { text: string; delay?: number; onDone?: () => void }) {
  const [shown, setShown] = useState(() => (reducedMotion() ? text.length : 0))
  useEffect(() => {
    if (shown >= text.length) {
      onDone?.()
      return
    }
    const pause = shown === 0 ? delay : text[shown - 1] === ' ' ? 90 : 34
    const timer = window.setTimeout(() => setShown((n) => n + 1), pause)
    return () => window.clearTimeout(timer)
    // onDone is called once, when the line completes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, text, delay])
  return (
    <span className="teleprinter" aria-label={text}>
      <span aria-hidden="true">{text.slice(0, shown)}</span>
      {shown < text.length && <i className="teleprinter__head" aria-hidden="true" />}
    </span>
  )
}
