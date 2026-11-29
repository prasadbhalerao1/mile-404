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

/** The green sign over Interstate 40: the visitor's own address, as a road. */
export const signLines = (road: string): string[] => [road, 'NEXT RIGHT']

export const BARRICADE_LINES = ['MILE 404', 'CLOSED 1961']

/** Mile markers counting down toward the turn. */
export const MILE_MARKERS = ['407', '406', '405'] as const
