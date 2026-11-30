// "The Welcome Never Ends": the homepage story as a pure state machine (docs/HOMEPAGE_STORY.md).
// The town keeps its 1961 welcome running on three things; the visitor shuts down each one.

export type Stage =
  | 'intro'
  /** WHERE IS EVERYBODY? Golden hour, the town performing for nobody. */
  | 'arrival'
  /** Mission 1 · THE LAST SHOWING: the projector is running; night is falling. */
  | 'showing'
  /** Mission 2 · DEAD AIR: the loudspeakers are calling out the black Cadillac. */
  | 'deadAir'
  /** Mission 3 · NO VACANCY: the motel's sign and its rooms. */
  | 'noVacancy'
  /** Everything is dark. Drive back to Main Street. */
  | 'homecoming'
  /** The guest of honour. The welcome runs again, and the visitor keeps driving. */
  | 'home'

export interface WelcomeState {
  readonly stage: Stage
  /** WHM found on 40.4 inside the transmitter hut: the cutoff switch is live. */
  readonly tuned: boolean
  /** The motel register signed: the desk hands over the key to the disconnect box. */
  readonly signed: boolean
  readonly note: string
}

export type WelcomeEvent =
  | { type: 'introDone' }
  | { type: 'projectorRolls' }
  | { type: 'projectorStopped' }
  | { type: 'tuned' }
  | { type: 'transmitterCut' }
  | { type: 'signed'; note: string }
  | { type: 'signCut' }
  | { type: 'arrivedHome' }
  /** A saved run (save.ts): only ever accepted before the story has begun. */
  | { type: 'resume'; state: WelcomeState }

export const INITIAL_WELCOME: WelcomeState = { stage: 'intro', tuned: false, signed: false, note: '' }

/** Each event only counts in the stage it belongs to, so a stray or repeated event changes nothing. */
export function welcomeReducer(state: WelcomeState, event: WelcomeEvent): WelcomeState {
  const at = (stage: Stage, next: Partial<WelcomeState>): WelcomeState => (state.stage === stage ? { ...state, ...next } : state)
  switch (event.type) {
    case 'introDone':
      return at('intro', { stage: 'arrival' })
    case 'projectorRolls':
      return at('arrival', { stage: 'showing' })
    case 'projectorStopped':
      return at('showing', { stage: 'deadAir' })
    case 'tuned':
      return at('deadAir', { tuned: true })
    case 'transmitterCut':
      return state.stage === 'deadAir' && state.tuned ? { ...state, stage: 'noVacancy' } : state
    case 'signed':
      return at('noVacancy', { signed: true, note: event.note.trim().slice(0, 140) })
    case 'signCut':
      return state.stage === 'noVacancy' && state.signed ? { ...state, stage: 'homecoming' } : state
    case 'arrivedHome':
      return at('homecoming', { stage: 'home' })
    case 'resume':
      return state.stage === 'intro' ? event.state : state
  }
}

export type WelcomePlace = 'drivein' | 'radio' | 'register' | 'disconnect'

/** Where the guide points: the place the current mission is about, or the road home. */
export function welcomeTarget(state: WelcomeState): WelcomePlace | 'home' | null {
  switch (state.stage) {
    case 'showing':
      return 'drivein'
    case 'deadAir':
      return 'radio'
    case 'noVacancy':
      return state.signed ? 'disconnect' : 'register'
    case 'homecoming':
      return 'home'
    default:
      return null
  }
}

/** Only the place the current mission needs will open. */
export function canEnterWelcome(state: WelcomeState, place: string): boolean {
  const target = welcomeTarget(state)
  if (place === 'register') return state.stage === 'noVacancy'
  return place === target
}

/** The clipboard: a headline and one line saying where. */
export function welcomeObjective(state: WelcomeState): string {
  switch (state.stage) {
    case 'intro':
    case 'arrival':
      return 'WHERE IS EVERYBODY?'
    case 'showing':
      return 'STOP THE PROJECTOR. The Starlight Drive-In, west of town: park by the projection booth.'
    case 'deadAir':
      return 'SHUT DOWN THE TRANSMITTER. WHM, at the north end of Main Street.'
    case 'noVacancy':
      return state.signed
        ? 'TURN OFF THE MOTEL SIGN. The disconnect box is round the back, at the end of the service lane.'
        : "TURN OFF THE MOTEL SIGN. The key to the disconnect box is behind the motel's front desk."
    case 'homecoming':
      return 'DRIVE BACK TO MAIN STREET.'
    case 'home':
      return 'YOU ARE HOME.'
  }
}

/**
 * Golden hour until the projector starts; night through the three missions and the drive home;
 * and at the guest of honour the sun comes back, 17:17 again, as the welcome restarts.
 */
export const isNight = (state: WelcomeState): boolean => state.stage !== 'intro' && state.stage !== 'arrival' && state.stage !== 'home'

/** The Continue button's words for a saved stage. */
export function missionName(stage: Stage): string {
  switch (stage) {
    case 'showing':
      return 'Mission 1 · The Last Showing'
    case 'deadAir':
      return 'Mission 2 · Dead Air'
    case 'noVacancy':
      return 'Mission 3 · No Vacancy'
    case 'homecoming':
      return 'The road home'
    default:
      return 'Hollow Mile'
  }
}
