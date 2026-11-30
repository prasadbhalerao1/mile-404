// "The Telegram": the film every 404 visitor sees. All of its words and its timeline live here.
// Times are seconds from the moment the visitor tunes in.

export const TELEGRAM_TIMES = {
  /** The first telegram types itself over black. */
  telegram: 0,
  /** The picture opens on Interstate 40 at night; the scripted drive runs from here. */
  drive: 8.5,
  /** The radio needle drifts to 40.4 by itself, and June reads the road report. */
  radio: 24.5,
  /** The car rolls to a stop in the lot; the headlights die. */
  stopped: 33,
  /** Headlights flicker back: someone at the edge of the light, facing the town. */
  figure: 34.6,
  /** Black again. The telegraph starts up a second time. */
  ending: 36.2,
  /** Lights back on: the figure is at the driver's window. */
  window: 44,
  /** A last blink of black, and the figure is gone. Play begins. */
  done: 45.6,
} as const

export const DRIVE_SECONDS = TELEGRAM_TIMES.stopped - TELEGRAM_TIMES.drive

/** The first telegram: the town expecting a guest, by the front road. */
export function firstTelegram(): string[] {
  return ['17 NOV 1961 · 17:17', 'TO MILEPOST MOTEL', 'GUEST ARRIVING TONIGHT', 'BY THE FRONT ROAD STOP', 'PREPARE ROOM 404 STOP']
}

/** The second telegram, addressed to the road the visitor actually came in on. */
export function secondTelegram(road: string): string[] {
  return ['17 NOV 1961 · 17:17', `TO ${road}`, "YOU WEREN'T SUPPOSED", 'TO BE HERE STOP']
}

/** Stencilled on Interstate 40 ahead of the turn: the visitor's own address, as a road. */
export const stencilLines = (road: string): string[] => [road, 'NEXT RIGHT']

export const BARRICADE_LINES = ['MILE 404', 'CLOSED']
export const LOT_NOTICE = ['OVERFLOW PARKING', 'VEHICLES LEFT AT OWNERS’ RISK']


/** Sounds the captions describe, which the picture contradicts: silent viewers get their own dread. */
export const SOUND_CAPTIONS = {
  jingle: '[THE JINGLE · FOURTH NOTE OMITTED]',
  applause: '[APPLAUSE — THE STREET IS EMPTY]',
  radio: '[THE RADIO TUNES ITSELF]',
  engine: '[ENGINE OFF · ENGINE STILL RUNNING]',
  footsteps: '[FOOTSTEPS STOP BEHIND THE CAR]',
  window: '[SOMEONE AT THE WINDOW IS BREATHING]',
} as const

/** The 404 gate around the telegram slip, and the dark car after the film. */
export const GATE = {
  /** Under the start button: what pressing it does, in plain words. */
  hint: {
    lost: 'A 45-second film. Then the town is yours',
    town: 'Press to start: a short film, then you drive',
    resume: 'Press to carry on where you left off',
  },
  key: 'or press Enter',
  counting: (n: number): string => `RECEIVING IN ${n} STOP`,
  startingIn: (n: number): string => `Starting by itself in ${n}…`,
  /** Seconds before the countdown starts, and its length. */
  idleSeconds: 17,
  countSeconds: 5,
  soundOn: 'Sound on',
  soundIsOn: 'Sound on',
  soundIsOff: 'Sound off · turn on',
  /** Things to look at in the ruined street behind the 404's telegram, at their place in the frame (%). */
  spots: [
    { id: 'paint', x: 28, y: 24, label: 'TURN BACK', caption: '[Fresh paint. It was not there a minute ago.]' },
    { id: 'bureau', x: 76, y: 52, label: 'The tourism bureau', caption: "[The bureau's lights are on. It closed in 1961.]" },
    { id: 'lamp', x: 34, y: 79, label: 'The street lamp', caption: '[It hums. Hollow Mile was cut off from the grid in 1961.]' },
  ],
  /** Printed onto the telegram once the visitor has looked at everything in the street. */
  allSeen: ' You looked stop. Now receive stop.',
  figureGone: '[Nobody there. There was somebody there.]',
  /** The teleprinter's tape under the 404 slip, repeating. */
  tape: '404 · ROUTE NOT FOUND · STOP · NO CARRIER · STOP · RETURN TO SENDER · STOP · ',
  /** The 404 telegram's message, printed on the slip as it arrives. */
  message: (road: string, freq: string): string => `${road} does not exist stop. Freq ${freq} no carrier stop. We will wait for you stop.`,
  /** The watch in the corner of the gate: the homepage's runs toward 17:17 and never gets there. */
  date: '17 Nov 1961',
  clockFrom: 41,
  stopped: 'Stopped',
  ignition: 'Turn the key',
  /** The 404's loading, as the telegram receives it: real progress, and time left at this device's pace. */
  signal: {
    receiving: (percent: number, seconds: number | null): string => `Receiving ${percent}%${seconds ? ` · about ${seconds} sec` : ''}`,
    hold: 'Still tuning · one moment',
    clear: 'Signal clear',
  },
  /** The mile marker standing in the foreground of the 404's street. */
  marker: { word: 'MILE', number: '404' },
  /** The road map strip in the 404's bottom matte. */
  route: { label: 'Real places on Route 66', highway: 'Rt 66', ends: 'Road ends' },
  /** The 404 telegram takes a reply: the visitor says where they were going, the bureau answers. */
  reply: {
    label: 'Reply',
    prompt: 'Where were you going? Reply, and the bureau will answer.',
    placeholder: 'diner, motel, map…',
    send: 'Send',
    found: (name: string): string => `${name} is open stop. Take this road stop.`,
    none: 'No such place stop. These roads are real stop.',
    already: 'You are already here stop.',
    /** Words the bureau has its own answer for. */
    secrets: [
      { words: ['help', 'sos', 'lost'], answer: 'Nobody has come since 1961 stop. We kept the lights on stop.' },
      { words: ['1961'], answer: 'The year the road closed stop. Also this year stop.' },
      { words: ['1717', '17', 'time', 'clock'], answer: 'It is 17:17 stop. It is always 17:17 stop.' },
      { words: ['hello', 'hi', 'hey'], answer: 'Hello stop. We can hear you stop. Can you hear us stop.' },
      { words: ['who', 'name'], answer: 'The bureau stop. The town stop. The one by the lamp stop.' },
      { words: ['leave', 'exit', 'out', 'back'], answer: 'The road home is at the top of the page stop. It was always there stop.' },
    ],
  },
} as const
