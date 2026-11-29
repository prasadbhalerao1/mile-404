// The story as a pure state machine: acts, clues and the current objective.
// Rendering and audio react to it; nothing in here touches the DOM.

export type Act = 'intro' | 'arrival' | 'night' | 'escaped'
export type Place = 'diner' | 'radio' | 'register' | 'room404' | 'drivein' | 'payphone' | 'disconnect'

export interface StoryState {
  readonly act: Act
  readonly visited: readonly Place[]
  /** The radio has played June's last transmission on 40.4. */
  readonly heardJune: boolean
  /** The visitor signed the register; `note` is what they wrote (may be empty). */
  readonly signed: boolean
  readonly note: string
}

export type StoryEvent =
  | { type: 'introDone' }
  | { type: 'visited'; place: Place }
  | { type: 'heardJune' }
  | { type: 'signed'; note: string }
  | { type: 'twistSeen' }
  | { type: 'escaped' }

export const INITIAL_STORY: StoryState = { act: 'intro', visited: [], heardJune: false, signed: false, note: '' }

export const NOTE_LIMIT = 140

export function storyReducer(state: StoryState, event: StoryEvent): StoryState {
  switch (event.type) {
    case 'introDone':
      return state.act === 'intro' ? { ...state, act: 'arrival' } : state
    case 'visited':
      return state.visited.includes(event.place) ? state : { ...state, visited: [...state.visited, event.place] }
    case 'heardJune':
      return { ...state, heardJune: true }
    case 'signed':
      return { ...state, signed: true, note: event.note.trim().slice(0, NOTE_LIMIT) }
    case 'twistSeen':
      return state.act === 'arrival' ? { ...state, act: 'night' } : state
    case 'escaped':
      return { ...state, act: 'escaped' }
  }
}

/** Room 404 only opens once the visitor has signed the register. */
export function canEnter(state: StoryState, place: Place): boolean {
  // The payphone only rings after dark, and only once.
  if (place === 'payphone') return state.act === 'night' && !state.visited.includes('payphone')
  return place !== 'room404' || state.signed
}

/** Where the guide arrow points: the place the current objective is about. */
export function objectiveTarget(state: StoryState): Place | 'ramp' | null {
  if (state.act === 'night') return 'ramp'
  if (state.act !== 'arrival') return null
  if (!state.visited.includes('diner')) return 'diner'
  if (!state.heardJune) return 'radio'
  if (!state.signed) return 'register'
  return 'room404'
}

export function objective(state: StoryState): string {
  if (state.act === 'night') return 'Find the old road behind the motel. Follow the red.'
  if (state.act === 'escaped') return 'You got out.'
  if (!state.visited.includes('diner')) return "Find out why the town is empty. Start at Bell's Diner, on the left just before the crossroads."
  if (!state.heardJune) return 'Tune the radio to 40.4: press T in the car, or visit WHM, on the left past the crossroads.'
  if (!state.signed) return 'Sign the register at the Milepost Motel office, on the right just past the crossroads.'
  return 'Your key is waiting. Room 404 is the fourth door along the motel.'
}
