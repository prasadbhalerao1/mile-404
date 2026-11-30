import { GATE } from '../lore/telegram.ts'
import { REAL_ROUTES } from '../routing/routes.ts'

/**
 * A strip of 1961 road map in the bottom matte: Route 66 with the town's real places on it, every
 * one a link, and the visitor's road leaving it in red and ending at Mile 404.
 */
export function RouteStrip({ road, out }: { road: string; out: boolean }) {
  return (
    <nav className={`route-strip${out ? ' is-out' : ''}`} aria-label={GATE.route.label}>
      <span className="route-strip__name" aria-hidden="true">
        {GATE.route.highway}
      </span>
      <ol className="route-strip__stops">
        {REAL_ROUTES.map((route) => (
          <li key={route.path}>
            <a href={route.path}>{route.name}</a>
          </li>
        ))}
      </ol>
      <span className="route-strip__lost">
        <span className="route-strip__road">{road}</span>
        <span className="route-strip__end">{GATE.route.ends}</span>
      </span>
    </nav>
  )
}
