// The homepage's set-piece cues: written by the story (useFrontDoor), read every frame by the
// world's set pieces (src/world/welcome/). Plain mutable state, like the film's, so a cue never
// costs a React render of the canvas.

export type Projector = 'idle' | 'running' | 'dark'
export type MotelSign = 'off' | 'cycling' | 'dark'

export const show = {
  /** The drive-in's picture. 'idle' by day, 'running' once the projector starts, 'dark' once stopped. */
  projector: 'idle' as Projector,
  /** performance.now() when the screen cuts from the 1961 home movie to the visitor's own car. */
  liveAt: 0,
  /** performance.now() window in which the stopped screen shows a figure behind the car. */
  figureOnScreen: { from: 0, to: 0 },
  /** The homecoming: the screen shows the car from its back seat, with someone in it. */
  backSeat: false,
  /** WHM's mast beacon, and whether the dead antenna is turning to find the car. */
  beacon: false,
  antennaTracks: false,
  motel: 'off' as MotelSign,
  /** The one lit window after the sign dies, and when. */
  windowFigure: { from: 0, to: 0 },
  /** performance.now() the wave of lights began chasing the car home; 0 when not. */
  waveAt: 0,
  /** The crowd on Main Street, and the population on the board. */
  crowd: false,
  population: 1214,
  /** Set to ask the canvas for a snapshot; the snapshot (a data URL) becomes the 1961 photograph. */
  snapshot: false,
  photo: '',
}

/** Back to the start, for a fresh visit (and for tests). */
export function resetShow(): void {
  Object.assign(show, {
    projector: 'idle',
    liveAt: 0,
    figureOnScreen: { from: 0, to: 0 },
    backSeat: false,
    beacon: false,
    antennaTracks: false,
    motel: 'off',
    windowFigure: { from: 0, to: 0 },
    waveAt: 0,
    crowd: false,
    population: 1214,
    snapshot: false,
    photo: '',
  })
}

export const within = (window: { from: number; to: number }, now = performance.now()): boolean => now >= window.from && now <= window.to
