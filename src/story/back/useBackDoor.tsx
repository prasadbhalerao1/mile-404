import { useEffect, useState, type ReactNode } from 'react'
import { soundscape } from '../../audio/soundscape.ts'
import { Payphone } from '../moments/Payphone.tsx'

interface BackDoor {
  /** No missions here: the 404 is a place to explore, not a list of things to do. */
  readonly objective: null
  readonly canEnter: (place: string) => boolean
  readonly moment: (place: string) => ReactNode
  /** Something the HUD keeps on screen while it lasts, e.g. a phone ringing. */
  readonly cue: string | null
}

/**
 * The back door (every 404): the ruined town at night, with nothing to do but look around. The
 * only thing that answers is the payphone, once it starts ringing.
 */
export function useBackDoor({ enabled, roadName }: { enabled: boolean; roadName: string }): BackDoor {
  const [ringing, setRinging] = useState(false)
  const [answered, setAnswered] = useState(false)

  useEffect(() => {
    if (!enabled) return
    soundscape.onRing = () => setRinging(true)
    return () => {
      soundscape.onRing = null
    }
  }, [enabled])

  return {
    objective: null,
    cue: ringing && !answered ? 'A payphone is ringing by the gas station.' : null,
    canEnter: (place) => enabled && place === 'payphone' && ringing && !answered,
    moment: (place) => (place === 'payphone' ? <Payphone roadName={roadName} onHeard={() => setAnswered(true)} /> : null),
  }
}
