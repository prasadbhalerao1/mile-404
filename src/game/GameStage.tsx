import { Suspense, lazy, useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { soundscape } from '../audio/soundscape.ts'
import { voice } from '../audio/voice.ts'
import { TOWN_SOUNDS } from '../world/townSounds.ts'
import { useOfflineReady } from '../app/offline.ts'
import { Intro, type IntroPhase } from '../intro/Intro.tsx'
import { readMemory, writeMemory } from '../story/memory.ts'
import { Moment } from '../story/Moment.tsx'
import { Diner } from '../story/moments/Diner.tsx'
import { DriveIn } from '../story/moments/DriveIn.tsx'
import { Payphone } from '../story/moments/Payphone.tsx'
import { Radio } from '../story/moments/Radio.tsx'
import { Register } from '../story/moments/Register.tsx'
import { Room404 } from '../story/moments/Room404.tsx'
import { INITIAL_STORY, canEnter, objective, objectiveTarget, storyReducer, type Place } from '../story/story.ts'
import { Captions } from '../ui/Captions.tsx'
import { Controls } from '../ui/Controls.tsx'
import { Hud } from '../ui/Hud.tsx'
import { Guide } from '../ui/Guide.tsx'
import { Minimap } from '../ui/Minimap.tsx'
import { TouchStick } from '../ui/TouchStick.tsx'
import { DriveInput } from '../world/input.ts'
import { quality } from '../world/quality.ts'
import type { FilmShot } from '../world/IntroCamera.tsx'
import type { Haunt } from '../world/haunt/Residents.tsx'
import { teleport } from '../world/teleport.ts'
import { carTelemetry } from '../world/telemetry.ts'
import { CAR_START, FORBIDDEN, OLD_RAMP, STOPS, type Stop } from '../world/town.ts'
import './stage.css'
import '../ui/responsive.css'

// Three.js and the town load only when the visitor gets a 3D-capable device.
const WorldCanvas = lazy(() => import('../world/WorldCanvas.tsx'))

function canRender3D(): boolean {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'))
  } catch {
    return false
  }
}

const TOWN_CENTRE = { x: 0, z: -24 }

const TITLES: Record<Place, [kicker: string, title: string]> = {
  diner: ['Main Street · Open 24 hours', "Bell's Diner"],
  radio: ['Forty point four', 'WHM Radio'],
  register: ['Milepost Motel · Front desk', 'The visitor register'],
  room404: ['Milepost Motel', 'Room 404'],
  drivein: ['Starlight Drive-In · Tonight', 'The Last Transmission'],
  payphone: ['Outside the gas station · 17:17', 'The payphone'],
  disconnect: ['Milepost Motel · service lane', 'The disconnect box'],
}

interface GameStageProps {
  /** The road the visitor came in on: their broken URL, or the town's own exit on the homepage. */
  readonly roadName: string
  /** Real pages start the car parked at their place in town. */
  readonly startAt?: Place
  /** A broken URL: the visitor arrives in the forbidden lot, where missing pages end up. */
  readonly lost?: boolean
}

/** The haunted town: the whole game, shared by the homepage, the real pages and every 404. */
export function GameStage({ roadName, startAt, lost = false }: GameStageProps) {
  const memory = useMemo(() => writeMemory((m) => ({ ...m, visits: m.visits + 1 })), [])
  const returning = memory.visits > 1
  const [arrivedAt] = useState(() => new Date())
  const input = useMemo(() => new DriveInput(), [])
  const supported = useMemo(() => canRender3D(), [])

  // Everyone passes the gate (it unlocks sound) and sees the film; it can always be skipped.
  const [story, dispatch] = useReducer(storyReducer, INITIAL_STORY)
  const [stop, setStop] = useState<Stop | null>(null)
  const [open, setOpen] = useState<Place | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [soundOn, setSoundOn] = useState(false)
  const [phase, setPhase] = useState<IntroPhase | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [showControls, setShowControls] = useState(false)
  // Each crossing of the town edge replays a short heat-haze dissolve.
  const [haze, setHaze] = useState(0)
  const [wraps, setWraps] = useState(0)
  // Lost visitors start in the forbidden lot; driving out of it returns the town's daylight.
  const [inForbidden, setInForbidden] = useState(lost)
  // Where the car starts; the loading island and the film camera are placed around it.
  const [anchor] = useState(() => {
    const parked = STOPS.find((s) => s.place === startAt)
    const spot = lost ? { x: FORBIDDEN.x, z: FORBIDDEN.z - 14 } : parked ? { x: parked.x, z: parked.z - 6 } : CAR_START
    carTelemetry.x = spot.x
    carTelemetry.z = spot.z
    return spot
  })

  // After dark the town's doors stop answering; only the payphone does, and only once.
  const nightNow = story.act === 'night'
  const [ringing, setRinging] = useState(false)
  useEffect(() => {
    soundscape.onRing = () => setRinging(true)
    return () => {
      soundscape.onRing = null
    }
  }, [])
  const phoneWaiting = ringing && nightNow && !story.visited.includes('payphone')
  const reachable = stop && (stop.place === 'payphone' ? canEnter(story, 'payphone') : !nightNow) ? stop : null

  useEffect(() => {
    quality.hold = story.act === 'intro' || leaving
  }, [story.act, leaving])

  useEffect(() => {
    input.setPaused(open !== null || story.act === 'intro' || leaving)
  }, [input, open, story.act, leaving])

  const setSound = useCallback((on: boolean) => {
    voice.setSound(on)
    setSoundOn(on)
  }, [])

  const enter = useCallback(
    (place: Place) => {
      if (!canEnter(story, place)) {
        setNotice('Room 404 is locked. Its key is still behind the front desk.')
        return
      }
      setNotice(null)
      setOpen(place)
      soundscape.enter(place)
      // The payphone counts only once the call has been heard to the end.
      if (place !== 'payphone') dispatch({ type: 'visited', place })
    },
    [story],
  )

  const close = useCallback(() => {
    voice.stop()
    soundscape.leave()
    setOpen(null)
  }, [])

  // Said once, quietly, the moment the whole town is saved on this device.
  // Never during the night, where silence is the point.
  const actRef = useRef(story.act)
  useEffect(() => {
    actRef.current = story.act
  })
  const offline = useOfflineReady(() => {
    if (actRef.current === 'arrival') setNotice('Hollow Mile will still be here when the signal goes.')
  })

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (open || story.act === 'intro' || leaving) return
      // Never steal browser shortcuts such as Ctrl+R or Cmd+R.
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      // Enter on a focused link or button (the Home link above all) must do what that control says.
      const control = event.target instanceof Element && event.target.closest('a, button, select, [role="button"]')
      if ((event.key === 'Enter' || event.key === 'e') && reachable && !control) {
        event.preventDefault()
        enter(reachable.place)
      }
      // After dark the radio is no refuge either.
      if (event.key === 't' || event.key === 'T') {
        event.preventDefault()
        if (story.act === 'night') setNotice('The radio only hisses tonight.')
        else enter('radio')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enter, leaving, open, reachable, story.act])

  // Act III: the clock moves. June warns, the town keeps smiling.
  useEffect(() => {
    if (story.act !== 'night') return
    soundscape.nightfall()
    // Let the silence land and the bell ring before anyone speaks.
    const timer = window.setTimeout(() => {
      void (async () => {
        await voice.play('J5')
        await voice.play('N7')
      })()
    }, 7500)
    return () => window.clearTimeout(timer)
  }, [story.act])

  // Real pages begin parked outside their place; the film still plays first.
  useEffect(() => {
    if (lost) {
      teleport(FORBIDDEN.x, FORBIDDEN.z - 14, 0)
      return
    }
    const stopAt = STOPS.find((s) => s.place === startAt)
    if (stopAt) teleport(stopAt.x, stopAt.z - 6)
  }, [lost, startAt])

  useEffect(() => {
    if (!inForbidden || story.act === 'intro') return
    const timer = window.setInterval(() => {
      const outside = Math.hypot(carTelemetry.x - FORBIDDEN.x, carTelemetry.z - FORBIDDEN.z) > FORBIDDEN.radius
      if (outside) {
        setInForbidden(false)
        soundscape.setLot(false)
        setNotice('Hollow Mile. It is 17:17. It is always 17:17.')
      }
    }, 400)
    return () => window.clearInterval(timer)
  }, [inForbidden, story.act])

  // Global keys: sound and the controls card work everywhere except while typing.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'm' || event.key === 'M') setSound(!voice.soundOn)
      if (event.key === '?') setShowControls((shown) => !shown)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setSound])

  const onExit = useCallback(() => {
    soundscape.escape()
    dispatch({ type: 'escaped' })
    writeMemory((m) => ({ ...m, escaped: true }))
    setLeaving(true)
    window.setTimeout(() => window.location.assign('/'), 3200)
  }, [])

  const onSign = useCallback((note: string) => {
    dispatch({ type: 'signed', note })
    if (note.trim()) writeMemory((m) => ({ ...m, notes: [...m.notes, note.trim()].slice(-5) }))
  }, [])

  // The town's sound comes up under the title card, as the film hands the screen to the world.
  useEffect(() => {
    if (phase === 'title' || phase === 'drive' || story.act !== 'intro') soundscape.enterTown(TOWN_SOUNDS, lost)
  }, [phase, story.act, lost])

  const guide = objectiveTarget(story)
  const escaping = inForbidden && story.act === 'arrival'
  const target = escaping ? TOWN_CENTRE : guide === 'ramp' ? OLD_RAMP : (STOPS.find((s) => s.place === guide) ?? null)
  // The back door is night from the first second; the front door only after Room 404.
  const night = story.act === 'night' || story.act === 'escaped' || lost
  const ramp = story.act === 'night' || story.act === 'escaped'
  // Everything from the back door is exclusive to real 404 responses; the homepage never shows it.
  const haunt: Haunt = lost ? 'back' : 'off'
  // The more the visitor has done, and the more times the road has brought them back, the more are out.
  const escalation = wraps + story.visited.length + (story.signed ? 1 : 0)
  const film: FilmShot | null =
    story.act !== 'intro'
      ? null
      : phase === null || phase === 'gate'
        ? 'gate'
        : lost
          ? 'telegram'
          : phase === 'title'
            ? 'settle'
            : 'crane'

  if (!supported) {
    return <p className="stage-fallback">Your browser can't draw Hollow Mile in 3D, but the road home above still works.</p>
  }

  return (
    <section
      className={`stage${!lost && story.act === 'intro' && phase === 'newsreel' ? ' stage--newsreel' : ''}${leaving ? ' stage--leaving' : ''}`}
      aria-label="Hollow Mile, a town you can drive around"
    >
      <Suspense fallback={<div className="stage-void" />}>
        <WorldCanvas
          roadName={roadName}
          input={input}
          onStop={setStop}
          onWrap={() => {
            setHaze((count) => count + 1)
            setWraps((count) => count + 1)
            setNotice('The road brought you back into town.')
          }}
          night={night}
          ramp={ramp}
          haunt={haunt}
          escalation={escalation}
          onExit={onExit}
          film={film}
          filmNight={story.act === 'intro' && (lost || phase !== 'title')}
          anchor={anchor}
          island={story.act === 'intro' && (phase === null || phase === 'gate')}
        />
      </Suspense>

      {story.act === 'intro' ? (
        <Intro
          roadName={roadName}
          variant={lost ? 'lost' : 'town'}
          onSound={setSound}
          onPhase={setPhase}
          onDone={() => {
            dispatch({ type: 'introDone' })
            // Far off, on a loudspeaker, to someone who isn't the visitor.
            if (lost) void voice.play('N1')
            setShowControls(!returning)
            if (returning && !lost) setNotice('Welcome back to Hollow Mile.')
          }}
        />
      ) : (
        <Hud
          objective={
            escaping
              ? 'You are somewhere nobody was supposed to reach. Drive back into town.'
              : phoneWaiting
                ? `${objective(story)} A payphone is ringing by the gas station.`
                : objective(story)
          }
          stop={open || (escaping && reachable?.place !== 'payphone') ? null : reachable}
          notice={notice}
          soundOn={soundOn}
          onToggleSound={() => setSound(!soundOn)}
          onEnter={() => reachable && enter(reachable.place)}
          onRadio={() => (story.act === 'night' ? setNotice('The radio only hisses tonight.') : enter('radio'))}
        />
      )}

      {story.act !== 'intro' && !leaving && (
        <div className="stage-overlay">
          <Minimap target={target} night={night} />
          {!open && <Guide target={target && { ...target, label: escaping ? 'Hollow Mile' : guide === 'ramp' ? 'The old road' : ((target as Stop).label ?? '') }} />}
          {!open && <TouchStick input={input} />}
          {showControls && !open && <Controls offlineReady={offline.ready} onClose={() => setShowControls(false)} />}
        </div>
      )}

      {open && (
        <Moment kicker={TITLES[open][0]} title={TITLES[open][1]} onClose={close}>
          {open === 'diner' && <Diner />}
          {open === 'drivein' && <DriveIn roadName={roadName} />}
          {open === 'payphone' && <Payphone roadName={roadName} onHeard={() => dispatch({ type: 'visited', place: 'payphone' })} />}
          {open === 'radio' && (
            <Radio roadName={roadName} returning={returning} onHeardJune={() => dispatch({ type: 'heardJune' })} />
          )}
          {open === 'register' && (
            <Register signed={story.signed} previousNotes={readMemory().notes} onSign={onSign} />
          )}
          {open === 'room404' && (
            <Room404
              roadName={roadName}
              note={story.note}
              arrivedAt={arrivedAt}
              onTwist={() => {
                close()
                dispatch({ type: 'twistSeen' })
              }}
            />
          )}
        </Moment>
      )}

      {haze > 0 && <div key={haze} className="stage-haze" aria-hidden="true" />}

      <Captions />

      {leaving && <div className="stage-exit" aria-live="polite">All roads open.</div>}
    </section>
  )
}
