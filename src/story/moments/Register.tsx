import { useState } from 'react'
import { NOTE_LIMIT } from '../story.ts'

const OLD_ENTRIES = [
  ['M. Carter', '1961', 'Stayed one night.'],
  ['M. Carter', '1961', 'Stayed again.'],
  ['M. Carter', '1961', 'Stopped remembering why.'],
  ['R. & D. Ollie', '1961', "Don't take Route 6."],
  ['anonymous', '19??', 'There is no Route 6.'],
  ['J. Bell', '1961', 'Room 404. Checked out.'],
] as const

interface RegisterProps {
  readonly signed: boolean
  readonly previousNotes: readonly string[]
  readonly onSign: (note: string) => void
}

/** The Milepost Motel register. Signing it is how the visitor gets the key to Room 404. */
export function Register({ signed, previousNotes, onSign }: RegisterProps) {
  const [note, setNote] = useState('')

  return (
    <>
      <p>
        A leather register lies open on the front desk. The pen is still uncapped. Behind the desk, every hook on the
        key rack is full except one.
      </p>
      <ol className="register" aria-label="Earlier guests">
        {OLD_ENTRIES.map(([name, year, text]) => (
          <li key={text} className="handwriting">
            {name}, {year}: {text}
          </li>
        ))}
        {/* The same words can be signed twice, so the position keeps each entry distinct. */}
        {previousNotes.map((previous, index) => (
          <li key={`${index}-${previous}`} className="handwriting">
            You, earlier: {previous}
          </li>
        ))}
      </ol>
      {signed ? (
        <p className="found" role="status">
          You signed the register. Key 404 has been taken off its hook and left on the desk for you.
        </p>
      ) : (
        <form
          className="register__form"
          onSubmit={(event) => {
            event.preventDefault()
            onSign(note)
          }}
        >
          <label htmlFor="register-note">Leave a note for the next traveller who gets lost (optional)</label>
          <textarea
            id="register-note"
            maxLength={NOTE_LIMIT}
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <small>{NOTE_LIMIT - note.length} characters left</small>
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
