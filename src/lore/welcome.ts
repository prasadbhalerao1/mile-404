// Every spoken line of "The Welcome Never Ends". Where an existing recording fits, it is reused
// (`id`); every line is recorded (tools/voice/script.py).

import type { LineId } from './lines.ts'

export interface Line {
  /** An existing recording that says exactly these words, if there is one. */
  readonly id?: LineId
  /** Who says it, for the caption when there is no recording yet. */
  readonly who: 'June' | 'Announcer' | 'You'
  readonly text: string
}

export const WELCOME_LINES = {
  // Mission 1: the projector starts.
  showtime: { id: 'A3', who: 'Announcer', text: "Oh, don't miss tonight's special presentation at the Starlight Drive-In!" },
  // After the projector stops, on the car radio.
  picture: { id: 'J8', who: 'June', text: 'You stopped the picture. Good. Now listen to me. The voice is still broadcasting. Find WHM.' },
  // Mission 2: the loudspeakers, in a loop.
  speakers: [
    { id: 'N1', who: 'Announcer', text: "Welcome to Hollow Mile... America's little place to stop." },
    { id: 'N2', who: 'Announcer', text: "We hope you'll stay... a little longer." },
    { id: 'A4', who: 'Announcer', text: 'The black Cadillac is approaching Main Street.' },
    { id: 'N6', who: 'Announcer', text: 'We have a room for everyone.' },
  ],
  // After the transmitter dies.
  rooms: { id: 'J9', who: 'June', text: "The radio isn't the only thing keeping them here. Don't let it reserve a room for you." },
  // The guest of honour.
  honour: { id: 'A5', who: 'Announcer', text: 'Ladies and gentlemen... our guest of honour.' },
  // The visitor, reacting: arrival, the black screen, the antenna, the motel window, the photograph.
  hello: { id: 'P1', who: 'You', text: 'Hello? ...Is anybody here?' },
  booth: { id: 'P2', who: 'You', text: "There's... there's nobody in that booth." },
  turning: { id: 'P3', who: 'You', text: "It's... turning toward me." },
  sitting: { id: 'P4', who: 'You', text: "That's... that's how I'm sitting." },
  me: { id: 'P5', who: 'You', text: "What...? That's me. In 1961." },
  stay: { id: 'N2', who: 'Announcer', text: "We hope you'll stay... a little longer." },
} as const satisfies Record<string, Line | readonly Line[]>
