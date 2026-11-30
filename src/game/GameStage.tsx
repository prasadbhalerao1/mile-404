import { Suspense, lazy, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useOfflineReady } from '../app/offline.ts'
import { whenEngaged } from '../app/whenEngaged.ts'
import { soundscape } from '../audio/soundscape.ts'
import { synth } from '../audio/synth.ts'
import { voice } from '../audio/voice.ts'
import { Intro, type IntroPhase } from '../intro/Intro.tsx'
import { startEasterEggs } from '../story/back/easterEggs.ts'
import { useBackDoor } from '../story/back/useBackDoor.tsx'
import { Photograph } from '../story/front/Photograph.tsx'
import { clearRun } from '../story/front/save.ts'
import { useFrontDoor } from '../story/front/useFrontDoor.tsx'
import { missionName } from '../story/front/welcome.ts'
import { writeMemory } from '../story/memory.ts'
import { Moment } from '../story/Moment.tsx'
import { Captions } from '../ui/Captions.tsx'
import { Controls } from '../ui/Controls.tsx'
import { Guide } from '../ui/Guide.tsx'
import { Hud } from '../ui/Hud.tsx'
import { Minimap } from '../ui/Minimap.tsx'
import { ScareFlash } from '../ui/ScareFlash.tsx'
import { TouchStick } from '../ui/TouchStick.tsx'
import type { FilmShot } from '../world/IntroCamera.tsx'
import type { Haunt } from '../world/haunt/Residents.tsx'
import { DriveInput } from '../world/input.ts'
import { quality } from '../world/quality.ts'
import { teleport } from '../world/teleport.ts'
import { carTelemetry } from '../world/telemetry.ts'
import { TOWN_SOUNDS } from '../world/townSounds.ts'
import { CAR_START, FORBIDDEN, STOPS, type PlaceId, type Stop } from '../world/town.ts'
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

const TITLES: Partial<Record<PlaceId, [kicker: string, title: string]>> = {
  drivein: ['Starlight Drive-In · Projection booth', 'The Last Showing'],
  radio: ['WHM · The transmitter hut', 'Dead Air'],
  register: ['Milepost Motel · Front desk', 'The visitor register'],
  disconnect: ['Milepost Motel · Service lane', 'No Vacancy'],
  payphone: ['Outside the gas station · 17:17', 'The payphone'],
  receiver: ['The car radio · somewhere off 40.4', 'The Last Transmission'],
}

/** How often, in the 404, one more of the townspeople comes out. */
const ESCALATE_MS = 60_000

interface GameStageProps {
  /** The road the visitor came in on: their broken URL, or the town's own exit on the homepage. */
  readonly roadName: string
  /** Real pages start the car parked at their place in town. */
  readonly startAt?: PlaceId
  /** A broken URL: the back door. The visitor arrives in the forbidden lot, at night, with nothing to do but look. */
  readonly lost?: boolean
}

/**
 * The haunted town, shared by the homepage, the real pages and every 404. This is the shell: the
 * canvas, the intro, the HUD and the scenes. The front door's story lives in useFrontDoor, the
 * back door's exploration in useBackDoor; nothing passes between them.
 */
export function GameStage({ roadName, startAt, lost = false }: GameStageProps) {
  const memory = useMemo(() => writeMemory((m) => ({ ...m, visits: m.visits + 1 })), [])
  const returning = memory.visits > 1
  const input = useMemo(() => new DriveInput(), [])
  const supported = useMemo(() => canRender3D(), [])

  const [playing, setPlaying] = useState(false)
  // The gate and the film are ready at once; the 3D world (the heavy part) starts loading on the
  // visitor's first movement, tap or key, or after a few seconds, long before the film needs it.
  const [worldWanted, setWorldWanted] = useState(false)
  const [townWanted, setTownWanted] = useState(!lost)
  const prepareTown = useCallback(() => startTransition(() => setTownWanted(true)), [])
  useEffect(() => {
    let live = true
    // The 404 starts its road sooner: the telegram shows the signal coming in.
    void whenEngaged(lost ? 800 : 3500).then(() => live && setWorldWanted(true))
    return () => {
      live = false
    }
  }, [lost])
  const [phase, setPhase] = useState<IntroPhase | null>(null)
  const [stop, setStop] = useState<Stop | null>(null)
  const [open, setOpen] = useState<PlaceId | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [soundOn, setSoundOn] = useState(false)
  const [showControls, setShowControls] = useState(false)
  // Each crossing of the town edge replays a short heat-haze dissolve.
  const [haze, setHaze] = useState(0)
  const [wraps, setWraps] = useState(0)
  const [minutes, setMinutes] = useState(0)
  const [inForbidden, setInForbidden] = useState(lost)
  const openRef = useRef(open)
  useEffect(() => {
    openRef.current = open
  })

  // Where the car starts; the loading island and the film camera are placed around it.
  const [anchor] = useState(() => {
    const parked = STOPS.find((s) => s.place === startAt)
    const spot = lost ? { x: FORBIDDEN.x, z: FORBIDDEN.z - 14 } : parked ? { x: parked.x, z: parked.z - 6 } : CAR_START
    carTelemetry.x = spot.x
    carTelemetry.z = spot.z
    return spot
  })

  const close = useCallback(() => {
    voice.stop()
    soundscape.leave()
    setOpen(null)
  }, [])

  const front = useFrontDoor({ enabled: !lost, roadName, close, isOpen: () => openRef.current !== null })
  const back = useBackDoor({ enabled: lost, roadName })
  const door = lost ? back : front
  const ceremony = lost ? 'none' : front.ceremony
  const reachable = stop && door.canEnter(stop.place) ? stop : null

  useEffect(() => {
    quality.hold = !playing || ceremony !== 'none'
    input.setPaused(open !== null || !playing || ceremony !== 'none')
  }, [input, open, playing, ceremony])

  const setSound = useCallback((on: boolean) => {
    voice.setSound(on)
    setSoundOn(on)
  }, [])

  const enter = useCallback((place: PlaceId) => {
    setNotice(null)
    setOpen(place)
    soundscape.enter(place)
  }, [])

  const offline = useOfflineReady(() => setNotice('Hollow Mile will still be here when the signal goes.'))

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  // Enter at a place that will answer; never steal a focused control's Enter, or a browser shortcut.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (open || !playing) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      const control = event.target instanceof Element && event.target.closest('a, button, select, [role="button"]')
      if ((event.key === 'Enter' || event.key === 'e') && reachable && !control) {
        event.preventDefault()
        enter(reachable.place)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enter, open, playing, reachable])

  // Global keys: sound and the controls card work everywhere except while typing.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (event.key === 'm' || event.key === 'M') setSound(!voice.soundOn)
      if (event.key === '?') setShowControls((shown) => !shown)
      if (lost && (event.key === 'r' || event.key === 'R') && playing && !openRef.current) {
        setOpen('receiver')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setSound, lost, playing])

  // Real pages begin parked outside their place; a 404 in the lot. The film still plays first.
  useEffect(() => {
    if (lost) return teleport(FORBIDDEN.x, FORBIDDEN.z - 14, 0)
    const parked = STOPS.find((s) => s.place === startAt)
    if (parked) teleport(parked.x, parked.z - 6)
  }, [lost, startAt])

  // The back door: leaving the lot, and one more townsperson out every minute.
  useEffect(() => {
    if (!lost || !playing) return
    const lot = window.setInterval(() => {
      if (Math.hypot(carTelemetry.x - FORBIDDEN.x, carTelemetry.z - FORBIDDEN.z) <= FORBIDDEN.radius) return
      setInForbidden(false)
      soundscape.setLot(false)
      window.clearInterval(lot)
    }, 400)
    const clock = window.setInterval(() => setMinutes((m) => m + 1), ESCALATE_MS)
    return () => {
      window.clearInterval(lot)
      window.clearInterval(clock)
    }
  }, [lost, playing])

  // The 17:17 clock under the ruined town, from the moment the visitor has the wheel.
  useEffect(() => {
    if (!lost || !playing) return
    synth.heartbeat(true)
    return () => synth.heartbeat(false)
  }, [lost, playing])

  // The 404's easter eggs: the path is only matched against fixed words, never shown.
  useEffect(() => (lost && playing ? startEasterEggs(window.location.pathname) : undefined), [lost, playing])

  // The town's sound comes up under the title card, as the film hands the screen to the world.
  useEffect(() => {
    if (phase === 'title' || phase === 'drive' || playing) soundscape.enterTown(TOWN_SOUNDS, lost)
  }, [phase, playing, lost])

  const night = lost || front.night
  const haunt: Haunt = lost ? 'back' : 'off'
  const objective = lost ? back.cue : front.objective
  const target = lost ? null : front.target
  const film: FilmShot | null = playing
    ? ceremony === 'crowd'
      ? 'crane'
      : null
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

  const title = open ? TITLES[open] : undefined
  const opening = lost && !playing && phase !== 'handoff' && phase !== 'ignition' && phase !== 'done'

  return (
    <section className="stage" aria-label="Hollow Mile, a town you can drive around">
      <Suspense fallback={<div className="stage-void" />}>
        {(worldWanted || playing) && <WorldCanvas
          roadName={roadName}
          input={input}
          onStop={setStop}
          onWrap={() => {
            setHaze((count) => count + 1)
            setWraps((count) => count + 1)
            setNotice('The road brought you back into town.')
          }}
          night={night}
          instantNight={!lost && front.resumed}
          front={!lost}
          haunt={haunt}
          escalation={wraps + minutes}
          lostRoad={lost ? back.road : undefined}
          roads={lost ? back.roads : undefined}
          film={film}
          filmNight={!playing && (lost || phase !== 'title')}
          anchor={anchor}
          island={!playing && (phase === null || phase === 'gate')}
          opening={opening}
          openingRunning={phase !== null && phase !== 'gate'}
          loadTown={townWanted}
        />}
      </Suspense>

      {!playing ? (
        <Intro
          roadName={roadName}
          resume={!lost && front.saved ? { label: missionName(front.saved.stage), onContinue: front.resume, onRestart: clearRun } : undefined}
          variant={lost ? 'lost' : 'town'}
          onSound={setSound}
          onPhase={setPhase}
          onPrepareTown={prepareTown}
          onDone={() => {
            setPlaying(true)
            if (lost) {
              // Far off, on a loudspeaker, to someone who isn't the visitor.
              // Then the visitor, to nobody.
              void voice.play('N1').then(() => window.setTimeout(() => void voice.play('P6'), 1400))
              return
            }
            front.introDone()
            setShowControls(!returning)
          }}
        />
      ) : (
        <Hud
          objective={objective}
          stop={open || ceremony !== 'none' ? null : reachable}
          notice={inForbidden ? null : notice}
          soundOn={soundOn}
          onToggleSound={() => setSound(!soundOn)}
          onEnter={() => reachable && enter(reachable.place)}
          onControls={() => setShowControls((shown) => !shown)}
          onRadio={lost ? () => setOpen('receiver') : undefined}
        />
      )}

      {playing && ceremony === 'none' && (
        <div className="stage-overlay">
          <Minimap target={target} night={night} />
          {!open && <Guide target={target} />}
          {!open && <TouchStick input={input} />}
          {showControls && !open && <Controls offlineReady={offline.ready} offlineStatus={offline.status} onSaveOffline={offline.save} onClose={() => setShowControls(false)} />}
        </div>
      )}

      {open && title && (
        <Moment kicker={title[0]} title={title[1]} onClose={close}>
          {door.moment(open)}
        </Moment>
      )}

      {ceremony === 'photo' && <Photograph />}
      {lost && <ScareFlash />}
      {haze > 0 && <div key={haze} className="stage-haze" aria-hidden="true" />}
      <Captions />
    </section>
  )
}
