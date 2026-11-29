import { useEffect, useState } from 'react'
import './telegram.css'

interface TelegramProps {
  readonly lines: readonly string[]
  /** Characters per second, like a sounder printing tape. */
  readonly speed?: number
}

const reduced = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A 1961 telegram form over black. Its message types itself onto pasted paper strips, the way
 * telegrams were printed. Visitor-controlled text arrives already sanitised and is React text only.
 */
export function Telegram({ lines, speed = 26 }: TelegramProps) {
  const total = lines.reduce((sum, line) => sum + line.length, 0)
  const [shown, setShown] = useState(() => (reduced() ? total : 0))

  useEffect(() => {
    if (shown >= total) return
    const timer = window.setInterval(() => setShown((n) => Math.min(total, n + 1)), 1000 / speed)
    return () => window.clearInterval(timer)
  }, [shown, total, speed])

  // Where each strip starts in the whole message, so each shows only its typed part.
  const starts = lines.map((_, index) => lines.slice(0, index).reduce((sum, line) => sum + line.length, 0))
  return (
    <div className="telegram" role="img" aria-label={`A telegram: ${lines.join(' ')}`}>
      <p className="telegram__head" aria-hidden="true">
        TELEGRAM
      </p>
      <div className="telegram__body" aria-hidden="true">
        {lines.map((line, index) => {
          const visible = line.slice(0, Math.max(0, shown - starts[index]!))
          return (
            <p key={index} className="telegram__strip" data-empty={visible.length === 0}>
              {visible}
            </p>
          )
        })}
      </div>
    </div>
  )
}
