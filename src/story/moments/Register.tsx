import { useEffect, useRef, useState } from 'react'
import { fetchPage, newRequestId, ownEntries, postEntry, rememberEntry, reportEntry } from '../../register/client.ts'
import { MESSAGE_LIMIT, NAME_LIMIT, length, type RegisterEntry } from '../../register/validate.ts'

const OLD_ENTRIES = [
  ['M. Carter', '1961', 'Stayed one night.'],
  ['M. Carter', '1961', 'Stayed again.'],
  ['M. Carter', '1961', 'Stopped remembering why.'],
  ['R. & D. Ollie', '1961', "Don't take Route 6."],
  ['anonymous', '19??', 'There is no Route 6.'],
  ['J. Bell', '1961', 'Left the station on.'],
] as const

interface RegisterProps {
  readonly signed: boolean
  readonly previousNotes: readonly string[]
  readonly onSign: (note: string) => void
}

type Shared =
  | { readonly state: 'loading' }
  | { readonly state: 'ready'; readonly entries: readonly RegisterEntry[]; readonly next: string | null; readonly total: number; readonly offline: boolean }
  | { readonly state: 'offline' | 'error' }

type Sending =
  | { readonly state: 'idle' | 'sending' | 'sent' | 'offline' }
  | { readonly state: 'rejected' | 'failed'; readonly message: string }

const when = (at: number): string => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

/**
 * The Milepost Motel register. Signing it is how the visitor gets the key to the sign's disconnect box, and every
 * note written here is shared with whoever gets lost next.
 */
export function Register({ signed, previousNotes, onSign }: RegisterProps) {
  const [note, setNote] = useState('')
  const [name, setName] = useState('')
  const [shared, setShared] = useState<Shared>({ state: 'loading' })
  const [older, setOlder] = useState(false)
  const [sending, setSending] = useState<Sending>({ state: 'idle' })
  // One id per note: a retry of the same words is the same request, so it is only stored once.
  const [requestId, setRequestId] = useState(newRequestId)
  const [mine, setMine] = useState(ownEntries)
  const [reported, setReported] = useState<readonly string[]>([])
  const [attempt, setAttempt] = useState(0)
  const [reportNote, setReportNote] = useState(false)
  const confirmation = useRef<HTMLParagraphElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  // Signing removes the form; keep the keyboard inside the scene, on what just happened.
  useEffect(() => {
    if (signed) confirmation.current?.focus()
  }, [signed])

  useEffect(() => {
    const controller = new AbortController()
    fetchPage(undefined, controller.signal)
      .then((result) =>
        setShared(
          result.kind === 'ok'
            ? { state: 'ready', entries: [...result.page.entries].reverse(), next: result.page.next, total: result.page.total ?? 0, offline: result.offline }
            : { state: result.kind },
        ),
      )
      .catch(() => undefined)
    return () => controller.abort()
  }, [attempt])

  const loadOlder = async (): Promise<void> => {
    if (shared.state !== 'ready' || !shared.next) return
    setOlder(true)
    const result = await fetchPage(shared.next)
    setOlder(false)
    if (result.kind !== 'ok') return
    setShared({ ...shared, entries: [...[...result.page.entries].reverse(), ...shared.entries], next: result.page.next })
  }

  const send = async (words: string): Promise<void> => {
    setSending({ state: 'sending' })
    const result = await postEntry(name, words, requestId)
    if (result.kind === 'sent') {
      rememberEntry(result.entry.id)
      setMine((ids) => [...ids, result.entry.id])
      setShared((current) =>
        current.state === 'ready'
          ? current.entries.some((e) => e.id === result.entry.id)
            ? current
            : { ...current, entries: [...current.entries, result.entry], total: current.total + 1 }
          : { state: 'ready', entries: [result.entry], next: null, total: 1, offline: false },
      )
      setSending({ state: 'sent' })
      return
    }
    // A note the server refused needs new words, and so a new request.
    if (result.kind === 'rejected') setRequestId(newRequestId())
    setSending(result.kind === 'offline' ? { state: 'offline' } : { state: result.kind, message: result.message })
  }

  const report = async (id: string): Promise<void> => {
    setReported((ids) => [...ids, id])
    setReportNote(true)
    // The reported line disappears; focus moves to the page heading rather than into nothing.
    heading.current?.focus()
    await reportEntry(id)
  }

  const visible = shared.state === 'ready' ? shared.entries.filter((e) => !reported.includes(e.id)) : []

  return (
    <>
      <p>
        A leather register lies open on the front desk. The pen is still uncapped. Behind the desk, every hook on the
        key rack is empty except one, tagged in faded ink: SIGN.
      </p>
      <div className="register" role="region" tabIndex={0} aria-label="The register's pages">
        <ol className="register__page" aria-label="Guests in 1961">
          {OLD_ENTRIES.map(([who, year, text]) => (
            <li key={text} className="handwriting">
              {who}, {year}: {text}
            </li>
          ))}
        </ol>

        <section className="register__since" aria-labelledby="register-since" aria-busy={shared.state === 'loading'}>
          <h3 id="register-since" className="register__heading" ref={heading} tabIndex={-1}>
            {shared.state === 'ready' && shared.total > 0
              ? `Signed since 1961: ${shared.total} ${shared.total === 1 ? 'traveller' : 'travellers'}`
              : 'Signed since 1961'}
          </h3>
          {shared.state === 'ready' && shared.next && (
            <button type="button" className="register__more" onClick={() => void loadOlder()} disabled={older}>
              {older ? 'Turning back…' : 'Turn back a page'}
            </button>
          )}
          {shared.state === 'loading' && <p className="register__state">Turning the pages…</p>}
          {shared.state === 'error' && (
            <p className="register__state">
              The later pages are stuck together.{' '}
              <button type="button" className="register__more" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </button>
            </p>
          )}
          {(shared.state === 'offline' || (shared.state === 'ready' && shared.offline)) && (
            <p className="register__state">
              {shared.state === 'ready'
                ? 'No line out of Hollow Mile right now. These are the pages as you last saw them.'
                : 'No line out of Hollow Mile right now, so the later pages will not open.'}
            </p>
          )}
          {reportNote && (
            <p className="register__state" role="status">
              Thank you. The desk will look at that page.
            </p>
          )}
          {shared.state === 'ready' && visible.length === 0 && (
            <p className="register__state">Nobody else has signed yet. You would be the first.</p>
          )}
          {visible.length > 0 && (
            <ol className="register__page" aria-label="Travellers who signed after 1961">
              {visible.map((entry) => (
                <li key={entry.id} className="register__entry">
                  <span className="handwriting">
                    {entry.name}
                    {mine.includes(entry.id) ? ' (you)' : ''}, {when(entry.at)} · 17:17: {entry.message}
                  </span>
                  {!mine.includes(entry.id) && (
                    <button type="button" className="register__report" onClick={() => void report(entry.id)} aria-label={`Report the note from ${entry.name}`}>
                      Report
                    </button>
                  )}
                </li>
              ))}
            </ol>
          )}
          {/* Without the shared pages, the visitor's own notes are still in their copy. */}
          {shared.state !== 'ready' && previousNotes.length > 0 && (
            <ol className="register__page" aria-label="Your earlier notes">
              {previousNotes.map((previous, index) => (
                <li key={`${index}-${previous}`} className="handwriting">
                  You, earlier: {previous}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {signed ? (
        <>
          <p className="found" role="status" ref={confirmation} tabIndex={-1}>
            You signed the register. The key tagged SIGN is lying on the desk. Nobody took it off the hook.
          </p>
          <SendStatus sending={sending} onRetry={() => void send(note.trim())} />
          {/* The key is already given; a note the desk refused can be written again. */}
          {sending.state === 'rejected' && (
            <form
              className="register__form"
              onSubmit={(event) => {
                event.preventDefault()
                if (note.trim() && length(note) <= MESSAGE_LIMIT) void send(note.trim())
              }}
            >
              <label htmlFor="register-again">Write your note again</label>
              <textarea id="register-again" rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
              <small>{MESSAGE_LIMIT - length(note)} characters left.</small>
              <div className="register__actions">
                <button type="submit" className="action" disabled={!note.trim() || length(note) > MESSAGE_LIMIT}>
                  Add it to the register
                </button>
              </div>
            </form>
          )}
        </>
      ) : (
        <form
          className="register__form"
          onSubmit={(event) => {
            event.preventDefault()
            const words = note.trim()
            if (length(words) > MESSAGE_LIMIT) return
            onSign(words)
            if (words) void send(words)
          }}
        >
          <label htmlFor="register-name">Name (optional)</label>
          <input id="register-name" maxLength={NAME_LIMIT} value={name} autoComplete="off" onChange={(event) => setName(event.target.value)} />
          <label htmlFor="register-note">Leave a note for the next traveller who gets lost (optional)</label>
          <textarea id="register-note" maxLength={MESSAGE_LIMIT * 2} rows={2} value={note} onChange={(event) => setNote(event.target.value)} aria-describedby="register-note-help" />
          <small id="register-note-help">
            {MESSAGE_LIMIT - length(note)} characters left. Every traveller after you will read it. Please leave out names, addresses and phone numbers.
          </small>
          <div className="register__actions">
            <button type="submit" className="action">
              {note.trim() ? 'Sign the register' : 'Sign without a note'}
            </button>
          </div>
        </form>
      )}
    </>
  )
}

function SendStatus({ sending, onRetry }: { sending: Sending; onRetry: () => void }) {
  if (sending.state === 'idle') return null
  return (
    <p className="register__state" role="status">
      {sending.state === 'sending' && 'Writing your note into the register…'}
      {sending.state === 'sent' && 'Your note is in the register now. The next traveller will read it.'}
      {sending.state === 'offline' && 'No line out of Hollow Mile right now. Your note was not sent; it stays in your own copy.'}
      {sending.state === 'rejected' && `${sending.message} Your note was not added.`}
      {sending.state === 'failed' && (
        <>
          {sending.message} Your note was not added yet.{' '}
          <button type="button" className="register__more" onClick={onRetry}>
            Try again
          </button>
        </>
      )}
      {sending.state === 'offline' && (
        <>
          {' '}
          <button type="button" className="register__more" onClick={onRetry}>
            Try again
          </button>
        </>
      )}
    </p>
  )
}
