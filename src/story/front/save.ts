import type { Stage, WelcomeState } from './welcome.ts'

// The homepage run, saved in this visitor's own browser so a refresh doesn't cost them the night.
// Never sent anywhere: every browser profile and device keeps its own run. Storage can be missing
// (private mode, blocked site data), so every access is guarded and simply means "no resume".

const KEY = 'hollow-mile-run'
const VERSION = 1
/** The stages a run can be resumed at: after the film, before the ending. */
export const RESUMABLE: readonly Stage[] = ['showing', 'deadAir', 'noVacancy', 'homecoming']

interface Saved {
  readonly v: number
  readonly stage: Stage
  readonly tuned: boolean
  readonly signed: boolean
  readonly note: string
}

/** The saved run, if there is a valid one. */
export function readRun(): WelcomeState | null {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null
    if (!value || value.v !== VERSION || !RESUMABLE.includes(value.stage as Stage)) return null
    const state: WelcomeState = { stage: value.stage as Stage, tuned: value.tuned === true, signed: value.signed === true, note: typeof value.note === 'string' ? value.note.slice(0, 140) : '' }
    // The same rules the reducer enforces: you can't be past the transmitter without having tuned.
    if ((state.stage === 'noVacancy' || state.stage === 'homecoming') && !state.tuned) return null
    if (state.stage === 'homecoming' && !state.signed) return null
    return state
  } catch {
    return null
  }
}

export function writeRun(state: WelcomeState): void {
  try {
    if (!RESUMABLE.includes(state.stage)) return
    const saved: Saved = { v: VERSION, stage: state.stage, tuned: state.tuned, signed: state.signed, note: state.note }
    localStorage.setItem(KEY, JSON.stringify(saved))
  } catch {
    // Not saved; the run still plays.
  }
}

export function clearRun(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing to clear.
  }
}
