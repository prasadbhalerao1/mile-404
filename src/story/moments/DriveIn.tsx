import { useEffect, useState } from 'react'
import { voice } from '../../audio/voice.ts'

/** The Starlight Drive-In: the screen still shows 17 November 1961, and one speaker still works. */
export function DriveIn({ roadName }: { roadName: string }) {
  const [listening, setListening] = useState(false)

  useEffect(() => () => voice.stop(), [])

  const listen = (): void => {
    setListening(true)
    voice.playEffect('static', 0.5)
  }

  return (
    <>
      <p>
        Rows of speaker posts face a screen that has been showing the same frame since 1961: a ribbon being cut across a
        new highway. Every speaker hangs on its post, except the one beside you, which is already in the window.
      </p>
      <button type="button" className="action" onClick={listen} disabled={listening}>
        Turn up the speaker
      </button>
      {listening && (
        <div className="found" role="status">
          Under the hiss, a woman's voice, very faint, reading something out:
          <br />
          <em>
            "…new arrivals this evening. One car, coming in on {roadName}. If anyone sees them, tell them the old road
            behind the motel is still open. Tell them before the lights come on…"
          </em>
        </div>
      )}
    </>
  )
}
