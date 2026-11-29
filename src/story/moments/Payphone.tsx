import { useEffect, useState } from 'react'
import { soundscape } from '../../audio/soundscape.ts'
import { voice } from '../../audio/voice.ts'

type Beat = 'lifted' | 'june' | 'operator' | 'dead'

/**
 * The payphone by the gas station rings once, after dark. A little window nobody fitted in 1961
 * shows the road the visitor came in on; June gets two seconds on the line before the town does.
 */
export function Payphone({ roadName }: { roadName: string }) {
  const [beat, setBeat] = useState<Beat>('lifted')

  useEffect(() => {
    let live = true
    const timer = window.setTimeout(() => {
      void (async () => {
        if (!live) return
        setBeat('june')
        await voice.play('J3', { phone: true })
        if (!live) return
        // Somebody else picks up on the same line.
        voice.playEffect('static', 0.4)
        setBeat('operator')
        await voice.play('N8', { phone: true })
        if (!live) return
        soundscape.hangUp()
        voice.caption('[The line goes dead. A dial tone.]', 3500)
        setBeat('dead')
      })()
    }, 1400)
    return () => {
      live = false
      window.clearTimeout(timer)
      voice.stop()
    }
  }, [])

  return (
    <>
      <p>
        The receiver is warm, as if someone has only just put it down. Above the dial there is a small glass window
        that payphones did not have in 1961. It is lit, and it reads:
      </p>
      <p className="payphone__window" aria-label={`The phone's window reads: calling from ${roadName}`}>
        <span className="payphone__label">Calling from</span>
        {roadName}
      </p>
      <div className="payphone__line" role="log" aria-live="polite">
        {beat === 'lifted' && <p>Breathing on the line. Then a woman, close to the mouthpiece:</p>}
        {beat !== 'lifted' && (
          <p>
            <span className="payphone__who">June:</span> <em>"You're not supposed to be listening to this."</em>
          </p>
        )}
        {(beat === 'operator' || beat === 'dead') && (
          <p>
            <span className="payphone__who">The operator, cutting in:</span> <em>"Two hundred? Oh, no, dear. Still four-oh-four."</em>
          </p>
        )}
        {beat === 'dead' && <p className="found">The line is dead. The little window still reads {roadName}.</p>}
      </div>
    </>
  )
}
