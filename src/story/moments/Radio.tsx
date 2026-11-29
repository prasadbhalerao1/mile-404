import { useEffect, useRef, useState } from 'react'
import { voice } from '../../audio/voice.ts'
import type { LineId } from '../../lore/lines.ts'
import './radio.css'

const MIN = 39.5
const MAX = 41.0
const SECRET_PATH = ['39.9', '40.1', '40.3', '40.4']

interface Station {
  readonly label: string
  readonly lines: (returning: boolean) => LineId[]
}

const STATIONS: Record<string, Station> = {
  '39.9': { label: 'Weather', lines: () => ['N3'] },
  '40.1': { label: 'Town notices', lines: () => ['N4'] },
  '40.4': { label: 'WHM · June Bell', lines: (returning) => (returning ? ['J6', 'J2'] : ['J2']) },
  '40.7': { label: 'Another Hollow Mile', lines: () => ['H1', 'H2'] },
}

interface RadioProps {
  readonly roadName: string
  readonly returning: boolean
  readonly onHeardJune: () => void
}

/** WHM's tuning dial. Stations play when the needle rests on them; between them, only static. */
export function Radio({ roadName, returning, onHeardJune }: RadioProps) {
  const [frequency, setFrequency] = useState(39.7)
  const [readout, setReadout] = useState('Static')
  const history = useRef<string[]>([])
  const playing = useRef(0)
  // Held in a ref: a new callback from the parent must not restart what is already playing.
  const heard = useRef(onHeardJune)
  useEffect(() => {
    heard.current = onHeardJune
  })

  useEffect(() => () => voice.stop(), [])

  useEffect(() => {
    const key = frequency.toFixed(1)
    const timer = window.setTimeout(async () => {
      const run = ++playing.current
      if (history.current.at(-1) !== key) history.current.push(key)
      voice.stop()

      if (key === '40.3') {
        setReadout(`Road report: ${roadName} closed. No detour.`)
        return
      }
      if (key === '41.0') {
        setReadout('Nothing. Not even static.')
        return
      }
      const station = STATIONS[key]
      if (!station) {
        setReadout('Static')
        return
      }
      setReadout(station.label)

      const secret = history.current.slice(-SECRET_PATH.length).join() === SECRET_PATH.join()
      const lines: LineId[] = secret && key === '40.4' ? ['J3', ...station.lines(returning)] : station.lines(returning)
      for (const line of lines) {
        if (run !== playing.current) return
        await voice.play(line)
      }
      if (key === '40.4' && run === playing.current) heard.current()
    }, 450)
    return () => window.clearTimeout(timer)
  }, [frequency, returning, roadName])

  const position = ((frequency - MIN) / (MAX - MIN)) * 100

  return (
    <div className="radio">
      <div className="radio__scale" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (MIN + i * 0.1).toFixed(1)).map((mark) => (
          <span key={mark} className={mark === '40.4' ? 'radio__mark radio__mark--worn' : 'radio__mark'}>
            {mark.endsWith('.0') || mark === '40.4' ? mark : ''}
          </span>
        ))}
        <span className="radio__needle" style={{ left: `${position}%` }} />
      </div>
      <label className="radio__label" htmlFor="radio-dial">
        Tune the dial <span>{frequency.toFixed(1)} · {readout}</span>
      </label>
      <input
        id="radio-dial"
        className="radio__dial"
        type="range"
        min={MIN}
        max={MAX}
        step={0.1}
        value={frequency}
        aria-valuetext={`${frequency.toFixed(1)}, ${readout}`}
        onChange={(event) => setFrequency(Number(event.target.value))}
      />
      <div className="radio__presets" role="group" aria-label="Stations">
        {['39.9', '40.1', '40.3', '40.4', '40.7', '41.0'].map((preset) => (
          <button key={preset} type="button" className="action action--ghost" onClick={() => setFrequency(Number(preset))}>
            {preset}
          </button>
        ))}
      </div>
    </div>
  )
}
