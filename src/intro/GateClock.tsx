import { useEffect, useState } from 'react'
import { GATE } from '../lore/telegram.ts'
import { reducedMotion } from '../world/haunt/scares.ts'

/**
 * The watch in the corner of the gate. On the homepage it runs toward 17:17 and stops one second
 * short, the way the jingle stops one note short. On the 404 it has already stopped.
 */
export function GateClock({ stopped, out }: { stopped: boolean; out: boolean }) {
  const [second, setSecond] = useState(() => (stopped || reducedMotion() ? 59 : GATE.clockFrom))
  useEffect(() => {
    if (stopped || second >= 59) return
    const timer = window.setTimeout(() => setSecond((s) => s + 1), 1000)
    return () => window.clearTimeout(timer)
  }, [stopped, second])
  const time = stopped ? '17:17:00' : `17:16:${String(second).padStart(2, '0')}`
  return (
    <p className={`gate-clock${out ? ' is-out' : ''}${!stopped && second >= 59 ? ' is-held' : ''}`} aria-hidden="true">
      <span>{GATE.date}</span>
      <span className="gate-clock__time">
        <i className="gate-clock__dot" />
        {time}
        {stopped && <em> · {GATE.stopped}</em>}
      </span>
    </p>
  )
}
