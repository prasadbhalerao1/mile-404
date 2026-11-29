import type { ArrivalRoute } from '../routing/arrival.ts'
import { suggestRoute } from '../routing/suggest.ts'

interface LostAppProps {
  readonly arrival: ArrivalRoute
}

/** The interactive layer. The static plain layer in 404.html already holds the message and Home. */
export function LostApp({ arrival }: LostAppProps) {
  const suggestion = suggestRoute(arrival.segments)

  return (
    <section className="lost-suggestion" aria-label="Where you might have meant to go">
      {suggestion ? (
        <p>
          We think you meant <a href={suggestion.route.path}>{suggestion.route.name}</a>.
        </p>
      ) : (
        <p>
          No road in Hollow Mile matches <code>{arrival.display}</code>.
        </p>
      )}
    </section>
  )
}
