import { quality, useQuality, type QualityMode } from '../world/quality.ts'
import { isTouch } from './pointer.ts'
import './controls.css'

const BINDINGS: [keys: string[], action: string][] = [
  [['W', '↑'], 'Drive'],
  [['S', '↓'], 'Brake · reverse'],
  [['A', 'D', '←', '→'], 'Steer'],
  [['Enter', 'E'], 'Go inside when parked in a pool of light'],
  [['T'], 'Tune the car radio'],
  [['M'], 'Sound on or off'],
  [['Esc'], 'Back to the car'],
  [['?'], 'Show these controls'],
]

/** The same card on a phone or tablet, in the language of thumbs. */
const TOUCH_BINDINGS: [keys: string[], action: string][] = [
  [['Stick'], 'Drag up to drive, down to brake, sideways to steer'],
  [['Tap'], "The place's name to go inside"],
  [['📻'], 'Tune the car radio'],
  [['🔊'], 'Sound on or off'],
]

interface ControlsProps {
  readonly onClose: () => void
  /** Every file the town needs is saved on this device. */
  readonly offlineReady?: boolean
}

/** The controls card, pinned to the dashboard like a note the last driver left behind. */
export function Controls({ onClose, offlineReady = false }: ControlsProps) {
  const { mode, tier } = useQuality()
  return (
    <aside className="controls" aria-labelledby="controls-title">
      <p className="controls__kicker">Left on the dashboard</p>
      <h2 id="controls-title" className="controls__title">
        How to drive out of here
      </h2>
      <dl className="controls__list">
        {(isTouch() ? TOUCH_BINDINGS : BINDINGS).map(([keys, action]) => (
          <div key={action} className="controls__row">
            <dt>
              {keys.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
      <label className="controls__quality">
        Picture
        <select value={mode} onChange={(event) => quality.setMode(event.target.value as QualityMode)}>
          <option value="auto">Automatic ({tier})</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low: for older phones</option>
        </select>
      </label>
      <p className="controls__offline">
        {offlineReady ? 'Saved on this device: Hollow Mile works without a signal.' : 'Not saved for offline yet.'}
      </p>
      <p className="controls__note">Follow the red marker on the map. Don't stay after dark.</p>
      <button type="button" className="controls__close" onClick={onClose}>
        Got it
      </button>
    </aside>
  )
}
