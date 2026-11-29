import { useEffect, useState } from 'react'
import { soundscape } from '../../audio/soundscape.ts'
import { voice } from '../../audio/voice.ts'

type Beat = 'lifted' | 'june' | 'town' | 'dead'

/**
 * The payphone by the gas station, after dark. It rings until it is answered. A small lit window
 * shows the road the visitor came in on; June is barely there before the town's own voice takes
 * the line.
 */
export function Payphone({ roadName, onHeard }: { roadName: string; onHeard: () => void }) {
  const [beat, setBeat] = useState<Beat>('lifted')

  useEffect(() => {
    let live = true
    const wait = (ms: number): Promise<void> => new Promise((resolve) => window.setTimeout(resolve, ms))
    void (async () => {
      await wait(1400)
      if (!live) return
      setBeat('june')
      voice.caption('[A woman, too faint to make out.]', 3200)
      await wait(3600)
      if (!live) return
      // A moment of dead line, then somebody else is there.
      await wait(600)
      if (!live) return
      setBeat('town')
      await voice.play('N2', { phone: true })
      if (!live) return
      soundscape.hangUp()
      voice.caption('[A click. The dial tone.]', 3500)
      setBeat('dead')
      onHeard()
    })()
    return () => {
      live = false
      voice.stop()
    }
    // The call plays once, from the moment the receiver is lifted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <>
      <p>The receiver is warm, as if someone has only just put it down. Above the dial, a small window is lit. It reads:</p>
      <p className="payphone__window">
        <span className="payphone__label">Calling from</span>
        <span className="visually-hidden">: </span>
        {roadName}
      </p>
      {/* The dialog's own live region: captions outside a modal may not be read. */}
      <div className="payphone__line" aria-live="polite">
        {beat === 'lifted' && <p>Breathing on the line.</p>}
        {beat !== 'lifted' && (
          <p>
            <span className="payphone__who">A woman, too faint to hear:</span> <em>"Don't pick up if it rings again."</em>
          </p>
        )}
        {(beat === 'town' || beat === 'dead') && (
          <p>
            <span className="payphone__who">Another voice, warm, on the same line:</span> <em>"We hope you'll stay... a little longer."</em>
          </p>
        )}
        {beat === 'dead' && <p className="found">The line is dead. The little window still reads {roadName}.</p>}
      </div>
    </>
  )
}
