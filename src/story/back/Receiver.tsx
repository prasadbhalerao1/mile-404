import { useEffect, useMemo, useRef, useState } from 'react'
import { audio, type Loop } from '../../audio/engine.ts'
import { synth } from '../../audio/synth.ts'
import { voice } from '../../audio/voice.ts'
import { BAND, FRAGMENTS, RECEIVER, frequencyFor } from '../../lore/transmission.ts'
import type { Suggestion } from '../../routing/suggest.ts'
import { reducedMotion } from '../../world/haunt/scares.ts'
import { readFragments, recordFragment } from './lostMemory.ts'
import './receiver.css'

// The 404's receiver ("The Last Transmission"). The visitor's broken road has its own frequency;
// the carrier drifts slowly around it. Hold the dial on it and a fragment of June's final
// broadcast comes through, and with it the way home.

/** How far off the carrier the signal is still audible (MHz). */
const WIDTH = 0.24
/** Signal strength that counts as locked, and how long it must be held (ms). */
const LOCK = 0.7
const HOLD_MS = 1400
const W = (name: string): string => `/audio/world/${name}.mp3`

interface ReceiverProps {
  /** The broken road, as safe display text. */
  readonly road: string
  /** This road's place in the visitor's list of broken roads: which fragment it carries. */
  readonly index: number
  readonly suggestion: Suggestion | null
}

const drift = (t: number): number => Math.sin(t * 0.35) * 0.035 + Math.sin(t * 0.91 + 1.7) * 0.015

export function Receiver({ road, index, suggestion }: ReceiverProps) {
  const target = useMemo(() => frequencyFor(road), [road])
  const fragment = index % FRAGMENTS.length
  const [frequency, setFrequency] = useState(() => (target > 40 ? BAND.min + 0.3 : BAND.max - 0.3))
  const [strength, setStrength] = useState(0)
  const [found, setFound] = useState<number[]>(() => readFragments())
  const [heard, setHeard] = useState(false)
  const [locked, setLocked] = useState(false)
  const scope = useRef<HTMLCanvasElement>(null)
  const live = useRef({ frequency, strength: 0, since: 0, locked: false })
  const loops = useRef<{ noise?: Loop; carrier?: Loop }>({})

  useEffect(() => {
    live.current.frequency = frequency
  }, [frequency])

  // Static and the carrier tone, mixed by how close the dial is.
  useEffect(() => {
    const noise = audio.loop(W('tuning'), { bus: 'effects', level: 0.35 })
    const carrier = audio.loop(W('carrier'), { bus: 'effects', level: 0, filter: 2200 })
    loops.current = { noise, carrier }
    return () => {
      noise.stop(0.4)
      carrier.stop(0.4)
      voice.stop()
    }
  }, [])

  // The drifting carrier, the meter, the scope: one animation loop.
  useEffect(() => {
    let frame = 0
    const start = performance.now()
    const still = reducedMotion()
    const tick = (now: number): void => {
      const t = (now - start) / 1000
      const offset = Math.abs(live.current.frequency - (target + drift(t)))
      const s = Math.max(0, 1 - offset / WIDTH)
      live.current.strength = s
      setStrength((prev) => (Math.abs(prev - s) > 0.02 ? s : prev))
      const { noise, carrier } = loops.current
      if (!live.current.locked) {
        noise?.fade(0.35 * (1 - s) + 0.04, 0.15)
        carrier?.fade(0.45 * s, 0.15)
      }
      if (s >= LOCK) {
        live.current.since ||= now
        if (!live.current.locked && now - live.current.since > HOLD_MS) {
          live.current.locked = true
          setLocked(true)
          noise?.fade(0.03, 0.8)
          carrier?.fade(0.12, 0.8)
          const found = recordFragment(fragment)
          setFound(found)
          void voice.play(FRAGMENTS[fragment]!.line).then(() => {
            setHeard(true)
            // All five: a ghost of the fourth note, the one the town is still waiting for.
            if (found.length >= FRAGMENTS.length) synth.fourthNote(1, 0.18)
          })
        }
      } else {
        live.current.since = 0
      }
      draw(scope.current, t, s, still)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, fragment])

  const readout = locked ? RECEIVER.locked : strength > 0.25 ? RECEIVER.close : RECEIVER.searching
  const position = ((frequency - BAND.min) / (BAND.max - BAND.min)) * 100
  const nudge = (by: number): void => setFrequency((f) => Math.min(BAND.max, Math.max(BAND.min, Math.round((f + by) * 100) / 100)))
  const home = suggestion?.route ?? { path: '/', name: 'Hollow Mile' }

  return (
    <div className="receiver">
      <p className="receiver__hint">{RECEIVER.hint}</p>
      <div className="receiver__face">
        <canvas ref={scope} className="receiver__scope" width={480} height={90} aria-hidden="true" />
        <div className="receiver__scale" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => BAND.min + i).map((mark) => (
            <span key={mark} style={{ left: `${((mark - BAND.min) / (BAND.max - BAND.min)) * 100}%` }}>
              {mark}
            </span>
          ))}
          <i className="receiver__needle" style={{ left: `${position}%` }} />
        </div>
        <div className="receiver__meter" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => (
            <b key={i} className={strength * 10 > i ? 'on' : ''} />
          ))}
        </div>
      </div>
      <label className="receiver__label" htmlFor="receiver-dial">
        Tune <span>{frequency.toFixed(2)} · {readout}</span>
      </label>
      <input
        id="receiver-dial"
        className="receiver__dial"
        type="range"
        min={BAND.min}
        max={BAND.max}
        step={0.01}
        value={frequency}
        aria-valuetext={`${frequency.toFixed(2)}, ${readout}, signal ${Math.round(strength * 100)} percent`}
        onChange={(event) => setFrequency(Number(event.target.value))}
      />
      <div className="receiver__fine" role="group" aria-label="Fine tuning">
        <button type="button" onClick={() => nudge(-0.1)} aria-label="Down 0.1">«</button>
        <button type="button" onClick={() => nudge(-0.01)} aria-label="Down 0.01">‹</button>
        <button type="button" onClick={() => nudge(0.01)} aria-label="Up 0.01">›</button>
        <button type="button" onClick={() => nudge(0.1)} aria-label="Up 0.1">»</button>
      </div>
      <p className="receiver__status" role="status">
        {locked ? RECEIVER.recovered(found.length) : ''}
      </p>
      {locked && (
        <div className="receiver__found">
          <ol className="receiver__fragments">
            {FRAGMENTS.map((f, i) => (
              <li key={f.line} className={found.includes(i) ? 'is-found' : ''}>
                {found.includes(i) ? f.text : '· · ·'}
              </li>
            ))}
          </ol>
          {heard && (
            <>
              <a className="receiver__home" href={home.path}>
                {RECEIVER.routeHome(home.name)}
              </a>
              <p className="receiver__again">{found.length >= FRAGMENTS.length ? RECEIVER.complete : RECEIVER.again}</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** An oscilloscope trace: noise when lost, a clean sine as the carrier comes in. */
function draw(canvas: HTMLCanvasElement | null, t: number, s: number, still: boolean): void {
  const g = canvas?.getContext('2d')
  if (!canvas || !g) return
  const { width, height } = canvas
  g.fillStyle = '#12090c'
  g.fillRect(0, 0, width, height)
  g.strokeStyle = s > LOCK ? '#9dff7a' : '#f1e6d6'
  g.globalAlpha = 0.85
  g.lineWidth = 2
  g.beginPath()
  const phase = still ? 0 : t * 6
  for (let x = 0; x <= width; x += 3) {
    const clean = Math.sin(x * 0.06 + phase) * height * 0.32 * s
    // Reduced motion: a fixed jagged line, not fresh noise every frame.
    const grain = still ? Math.sin(x * 12.9898) * 0.5 : Math.random() - 0.5
    const noise = grain * height * 0.8 * (1 - s) * (still ? 0.4 : 1)
    const y = height / 2 + clean + noise
    if (x === 0) g.moveTo(x, y)
    else g.lineTo(x, y)
  }
  g.stroke()
}
