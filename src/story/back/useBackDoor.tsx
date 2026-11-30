import { useEffect, useState, type ReactNode } from 'react'
import { soundscape } from '../../audio/soundscape.ts'
import { readArrivalRoute } from '../../routing/arrival.ts'
import { suggestRoute } from '../../routing/suggest.ts'
import { isTouch } from '../../ui/pointer.ts'
import { Payphone } from '../moments/Payphone.tsx'
import { recordRoad } from './lostMemory.ts'
import { Receiver } from './Receiver.tsx'

interface BackDoor {
  /** No missions here: the 404 is a place to explore, not a list of things to do. */
  readonly objective: null
  readonly canEnter: (place: string) => boolean
  readonly moment: (place: string) => ReactNode
  /** Something the HUD keeps on screen while it lasts, e.g. a phone ringing. */
  readonly cue: string | null
  /** Every broken road this browser has come in on, this one included. */
  readonly roads: readonly string[]
  readonly road: string
}

/**
 * The back door (every 404): the ruined town at night, with nothing to do but look around. The
 * only thing that answers is the payphone, once it starts ringing.
 */
export function useBackDoor({ enabled, roadName }: { enabled: boolean; roadName: string }): BackDoor {
  const [ringing, setRinging] = useState(false)
  const [answered, setAnswered] = useState(false)
  // The broken road, and its place among every broken road this browser has found.
  const [arrival] = useState(() => {
    const route = readArrivalRoute(window.location.pathname)
    const roads = enabled ? recordRoad(route.display) : []
    return { route, index: Math.max(0, roads.indexOf(route.display)), roads, suggestion: suggestRoute(route.segments) }
  })

  useEffect(() => {
    if (!enabled) return
    soundscape.onRing = () => setRinging(true)
    return () => {
      soundscape.onRing = null
    }
  }, [enabled])

  return {
    objective: null,
    cue: ringing && !answered ? 'A payphone is ringing by the gas station.' : `Your car radio is picking something up. ${isTouch() ? 'Tap Car radio' : 'Press R'} to tune it.`,
    roads: arrival.roads,
    road: arrival.route.display,
    canEnter: (place) => enabled && ((place === 'payphone' && ringing && !answered) || place === 'receiver'),
    moment: (place) =>
      place === 'payphone' ? (
        <Payphone roadName={roadName} onHeard={() => setAnswered(true)} />
      ) : place === 'receiver' ? (
        <Receiver road={arrival.route.display} index={arrival.index} suggestion={arrival.suggestion} />
      ) : null,
  }
}
