import { useProgress } from '@react-three/drei'
import './dial-loader.css'

const MIN = 38
const MAX = 42
const TARGET = 40.4

/**
 * Loading, as tuning a radio: the needle drifts across the band while the town streams in,
 * and settles on 40.4 the moment everything is ready. No percentage, no spinner.
 */
export function DialLoader() {
  const { progress } = useProgress()
  const ready = progress >= 100
  const frequency = MIN + (TARGET - MIN) * (progress / 100)
  const position = ((frequency - MIN) / (MAX - MIN)) * 100

  return (
    <div className={`dial-loader${ready ? ' dial-loader--ready' : ''}`} role="status" aria-live="polite">
      <div className="dial-loader__scale" aria-hidden="true">
        {Array.from({ length: 21 }, (_, i) => MIN + i * 0.2).map((mark) => (
          <span key={mark} className="dial-loader__tick" data-major={Number.isInteger(mark) ? '' : undefined}>
            {Number.isInteger(mark) ? mark : ''}
          </span>
        ))}
        <span className="dial-loader__needle" style={{ left: `${position}%` }} />
      </div>
      <p className="dial-loader__readout">
        {ready ? 'WHM 40.4' : `Tuning… ${frequency.toFixed(1)}`}
        <span className="visually-hidden">{ready ? ', ready' : `, loading ${Math.round(progress)} percent`}</span>
      </p>
    </div>
  )
}
