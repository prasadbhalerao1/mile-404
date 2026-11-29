import { createPortal } from 'react-dom'
import { roadName } from '../lore/road.ts'
import type { ArrivalRoute } from '../routing/arrival.ts'
import { suggestRoute } from '../routing/suggest.ts'
import { GameStage } from '../game/GameStage.tsx'

interface LostAppProps {
  readonly arrival: ArrivalRoute
}

function Suggestion({ arrival }: LostAppProps) {
  const suggestion = suggestRoute(arrival.segments)
  return suggestion ? (
    <>
      Did you mean <a href={suggestion.route.path}>{suggestion.route.name}</a>?
    </>
  ) : (
    <>
      Try the <a href="/map">visitor map</a>.
    </>
  )
}

export function LostApp({ arrival }: LostAppProps) {
  const slot = document.getElementById('help-suggestion')
  if (slot) slot.textContent = ''

  return (
    <>
      {slot && createPortal(<Suggestion arrival={arrival} />, slot)}
      <GameStage roadName={roadName(arrival.segments)} arrivalPath={arrival.display} lost />
    </>
  )
}
