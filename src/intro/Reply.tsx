import { useState, type FormEvent } from 'react'
import { synth } from '../audio/synth.ts'
import { GATE } from '../lore/telegram.ts'
import { REAL_ROUTES, type RealRoute } from '../routing/routes.ts'
import { suggestRoute } from '../routing/suggest.ts'
import { Teleprinter } from './Teleprinter.tsx'

interface Answer {
  readonly id: number
  readonly text: string
  readonly links: readonly RealRoute[]
}

const words = (text: string): string[] => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)

/** What the bureau prints back. Links only ever come from REAL_ROUTES. */
function answerFor(text: string, road: string): Omit<Answer, 'id'> {
  const typed = words(text)
  if (typed.join('') === words(road).join('')) return { text: GATE.reply.already, links: [] }
  const secret = GATE.reply.secrets.find((s) => typed.some((w) => (s.words as readonly string[]).includes(w)))
  if (secret) return { text: secret.answer, links: [] }
  const match = suggestRoute([text])
  if (match) return { text: GATE.reply.found(match.route.name), links: [match.route] }
  return { text: GATE.reply.none, links: REAL_ROUTES.filter((r) => r.path !== '/').slice(0, 3) }
}

/**
 * The reply line on the 404 telegram: the visitor types where they were going and the bureau
 * answers on the teleprinter, with a real road when there is one. Its height is fixed from the
 * start, so nothing on the page moves when an answer arrives.
 */
export function Reply({ road, ready }: { road: string; ready: boolean }) {
  const [draft, setDraft] = useState('')
  const [answer, setAnswer] = useState<Answer | null>(null)
  const [printed, setPrinted] = useState(false)

  const send = (event: FormEvent): void => {
    event.preventDefault()
    const text = draft.trim().slice(0, 60)
    if (!text) return
    synth.tap(0, 0.35)
    setPrinted(false)
    setAnswer({ id: (answer?.id ?? 0) + 1, ...answerFor(text, road) })
    setDraft('')
  }

  return (
    <form className={`slip-reply${ready ? ' is-ready' : ''}`} onSubmit={send} inert={!ready}>
      <p className="slip-reply__answer" aria-live="polite">
        {answer ? (
          <>
            <Teleprinter key={answer.id} text={answer.text} onDone={() => setPrinted(true)} />
            {answer.links.map((route) => (
              <a key={route.path} className={`slip-reply__link${printed ? ' is-in' : ''}`} href={route.path}>
                {route.name} →
              </a>
            ))}
          </>
        ) : (
          <span className="slip-reply__prompt">{GATE.reply.prompt}</span>
        )}
      </p>
      <label className="slip-reply__line">
        <span className="slip-reply__label">{GATE.reply.label}</span>
        <input
          className="slip-reply__input"
          value={draft}
          maxLength={60}
          placeholder={GATE.reply.placeholder}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="send"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button type="submit" className="slip-reply__send" disabled={!draft.trim()}>
          {GATE.reply.send}
        </button>
      </label>
    </form>
  )
}
