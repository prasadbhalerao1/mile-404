// Every spoken line of "The Welcome Never Ends". Where an existing recording fits, it is reused
// (`id`); new lines are captions until they are recorded (docs/VOICE_SCRIPT.md, "To record").

import type { LineId } from './lines.ts'

export interface Line {
  /** An existing recording that says exactly these words, if there is one. */
  readonly id?: LineId
  /** Who says it, for the caption when there is no recording yet. */
  readonly who: 'June' | 'Announcer'
  readonly text: string
}

export const WELCOME_LINES = {
  // Mission 1: the projector starts.
  showtime: { who: 'Announcer', text: "Oh, don't miss tonight's special presentation at the Starlight Drive-In!" },
  // After the projector stops, on the car radio.
  picture: { who: 'June', text: 'You stopped the picture. Good. Now listen to me. The voice is still broadcasting. Find WHM.' },
  // Mission 2: the loudspeakers, in a loop.
  speakers: [
    { id: 'N1', who: 'Announcer', text: "Welcome to Hollow Mile... America's little place to stop." },
    { id: 'N2', who: 'Announcer', text: "We hope you'll stay... a little longer." },
    { who: 'Announcer', text: 'The black Cadillac is approaching Main Street.' },
    { id: 'N6', who: 'Announcer', text: 'We have a room for everyone.' },
  ],
  // After the transmitter dies.
  rooms: { who: 'June', text: "The radio isn't the only thing keeping them here. Don't let it reserve a room for you." },
  // The guest of honour.
  honour: { who: 'Announcer', text: 'Ladies and gentlemen... our guest of honour.' },
  stay: { id: 'N2', who: 'Announcer', text: "We hope you'll stay... a little longer." },
} as const satisfies Record<string, Line | readonly Line[]>
