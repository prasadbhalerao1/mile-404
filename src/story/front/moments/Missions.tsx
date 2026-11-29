// The three scenes that end the missions. Each one is a place, a held breath, and a lever.

import { Radio } from '../../moments/Radio.tsx'
import { Lever } from './Lever.tsx'

export function ProjectorBooth({ onStopped }: { onStopped: () => void }) {
  return (
    <Lever
      control="power lever"
      onPulled={onStopped}
      scene={
        <p>
          The booth is hot and smells of scorched film. The projector runs by itself, the reel turning and turning, the
          beam pouring out through the port toward the screen. On the wall, one heavy power lever.
        </p>
      }
      after={<>The projector winds down with a long mechanical sigh. Out on the screen, the picture goes black.</>}
    />
  )
}

interface TransmitterProps {
  readonly roadName: string
  readonly tuned: boolean
  readonly onTuned: () => void
  readonly onCut: () => void
}

export function TransmitterHut({ roadName, tuned, onTuned, onCut }: TransmitterProps) {
  return (
    <Lever
      control="master cutoff"
      ready={tuned}
      onPulled={onCut}
      locked="The cutoff won't move while the carrier is drifting. Find the station first: tune the monitor to 40.4."
      scene={
        <>
          <p>
            The transmitter fills the hut, valves glowing orange behind the grille, humming loud enough to feel in your
            teeth. A monitor receiver sits on the bench, and beside it a big red master cutoff.
          </p>
          <Radio roadName={roadName} returning={false} onHeardJune={onTuned} />
        </>
      }
      after={<>The hum drops through the floor and stops. The valves fade from orange to nothing. Outside, the loudspeakers die mid-word.</>}
    />
  )
}

export function DisconnectBox({ onCut }: { onCut: () => void }) {
  return (
    <Lever
      control="disconnect"
      onPulled={onCut}
      scene={
        <p>
          A grey steel box at the foot of the pylon, padlocked. The key from the front desk turns in it as if it has been
          waiting. Inside, one lever, and a label in careful capitals: <em>SIGN · ROOMS · OFFICE</em>.
        </p>
      }
      after={<>A heavy clunk. The buzzing above you stops.</>}
    />
  )
}
