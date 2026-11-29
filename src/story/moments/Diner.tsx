import { useEffect, useState } from 'react'
import { voice } from '../../audio/voice.ts'

/** Bell's Diner: everything ready, nobody here. */
export function Diner() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [jukebox, setJukebox] = useState<'idle' | 'playing' | 'missing'>('idle')

  useEffect(() => {
    void voice.play('N5')
    return () => voice.stop()
  }, [])

  const playJukebox = (): void => {
    setJukebox('playing')
    window.setTimeout(() => setJukebox('missing'), 2600)
  }

  return (
    <>
      <p>
        The counter is set. Six cups, six stools, six slices of pie under glass. The coffee is still steaming. The
        bell over the door didn't ring when you came in.
      </p>
      <button type="button" className="action" onClick={() => setMenuOpen(true)} disabled={menuOpen}>
        Read the menu
      </button>
      {menuOpen && (
        <div className="found" role="status">
          BREAKFAST · LUNCH · DINNER · PIE OF THE DAY
          <br />
          <strong>TODAY'S SPECIAL: VISITOR</strong>
        </div>
      )}
      <button type="button" className="action action--ghost" onClick={playJukebox} disabled={jukebox !== 'idle'}>
        Put a nickel in the jukebox
      </button>
      {jukebox === 'playing' && <p role="status">♪ There's always room in Hollow Mile… ♪</p>}
      {jukebox === 'missing' && (
        <p className="found" role="status">
          The song stops halfway. The display reads: TRACK NOT FOUND.
        </p>
      )}
      <p>
        Someone has scratched a line into the counter with a fork: <em>"June said the map lies."</em>
      </p>
    </>
  )
}
