import { useEffect, useState } from 'react'
import { voice } from '../../audio/voice.ts'

interface Room404Props {
  readonly roadName: string
  readonly note: string
  readonly arrivedAt: Date
  readonly onTwist: () => void
}

/** Room 404: the tape, the two chairs, and June's logbook with a page that shouldn't exist. */
export function Room404({ roadName, note, arrivedAt, onTwist }: Room404Props) {
  const [stage, setStage] = useState<'room' | 'tape' | 'logbook'>('room')
  const time = arrivedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  useEffect(() => () => voice.stop(), [])

  const playTape = async (): Promise<void> => {
    setStage('tape')
    await voice.play('J4')
  }

  return (
    <>
      <p>
        An ordinary room. A made bed. A desk with a reel-to-reel recorder. One chair faces the window. A second chair
        faces the first, as if someone had been sitting across from you.
      </p>
      {stage === 'room' && (
        <button type="button" className="action" onClick={() => void playTape()}>
          Press PLAY on the tape
        </button>
      )}
      {stage !== 'room' && (
        <button type="button" className="action action--ghost" onClick={() => setStage('logbook')} disabled={stage === 'logbook'}>
          Open the station logbook on the desk
        </button>
      )}
      {stage === 'logbook' && (
        <article className="logbook" aria-label="WHM station logbook, last page">
          <p className="logbook__date">17 November 1961 · 17:17</p>
          <p className="handwriting">
            A traveller came through tonight, on a road that doesn't exist yet: {roadName}.
          </p>
          {note ? (
            <p className="handwriting">
              Before they left, they wrote me a note: "{note}"
            </p>
          ) : (
            <p className="handwriting">
              They didn't say a word. They signed, looked at the clock, and it said {time}.
            </p>
          )}
          <p className="handwriting">I'll keep the station on. Someone has to. — J.B.</p>
          <p className="handwriting">P.S. The old road starts behind the motel. Follow the red.</p>
          <button type="button" className="action" onClick={onTwist}>
            Close the logbook
          </button>
        </article>
      )}
    </>
  )
}
