import { createPortal } from 'react-dom'
import { HELP_TRANSLATIONS, helpLanguage } from '../lore/help.ts'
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

/** The same help, in the visitor's own language when the browser asks for one we have. */
function Translated() {
  const lang = helpLanguage(navigator.languages ?? [navigator.language])
  if (!lang) return null
  const line = HELP_TRANSLATIONS[lang]!
  return (
    <p lang={lang} className="help-bar__translated">
      {line.text} <a href="/">{line.home}</a>
    </p>
  )
}

/** "Back" beside "Road home", but only when there is somewhere to go back to. */
function GoBack() {
  if (window.history.length < 2) return null
  return (
    <button type="button" className="help-bar__back" onClick={() => window.history.back()}>
      ← Go back
    </button>
  )
}

export function LostApp({ arrival }: LostAppProps) {
  const slot = document.getElementById('help-suggestion')
  if (slot) slot.textContent = ''
  const bar = document.getElementById('lost')
  const back = document.getElementById('help-back')

  return (
    <>
      {slot && createPortal(<Suggestion arrival={arrival} />, slot)}
      {bar && createPortal(<Translated />, bar)}
      {back && createPortal(<GoBack />, back)}
      <GameStage roadName={roadName(arrival.segments)} lost />
    </>
  )
}
