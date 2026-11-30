import type { LineId } from './lines.ts'

// "The Last Transmission": every broken road has its own frequency, somewhere between 38 and 42,
// and on each one a piece of June's final broadcast is still going out. Five pieces in all; a
// visitor recovers one per broken road they find.

export const BAND = { min: 38, max: 42 } as const

export interface Fragment {
  readonly line: LineId
  readonly text: string
}

export const FRAGMENTS: readonly Fragment[] = [
  { line: 'J1', text: 'WHM, forty point four. Road report. …All roads open.' },
  { line: 'J3', text: "You're not supposed to be listening to this." },
  { line: 'J4', text: "It doesn't keep people. It keeps places. That's why you're here." },
  { line: 'J5', text: "The clock's moving. Go. Now." },
  { line: 'J2', text: "The way out is the old road behind the motel. It's marked in red. …I'll keep the station on." },
]

export const RECEIVER = {
  title: 'Car radio',
  hint: 'Every road that does not exist has its own frequency: yours is on the billboard. Turn the dial until the static clears and hold it there.',
  searching: 'Static',
  close: 'Something under the static…',
  locked: 'Signal',
  recovered: (n: number) => `Fragment ${n} of ${FRAGMENTS.length} of the last transmission recovered`,
  complete: 'All five fragments. The whole last transmission.',
  routeHome: (name: string) => `Take the old road home → ${name}`,
  again: 'Another broken road will carry another fragment.',
} as const

/** FNV-1a over the path: the same broken road always tunes to the same place on the dial. */
export function frequencyFor(path: string): number {
  let hash = 2166136261
  for (const char of path.toLowerCase()) {
    hash ^= char.codePointAt(0)!
    hash = Math.imul(hash, 16777619) >>> 0
  }
  const f = BAND.min + 0.2 + ((hash % 36) / 10)
  // 40.4 belongs to WHM in the town; the broken roads keep off it.
  return Math.abs(f - 40.4) < 0.05 ? 40.6 : Math.round(f * 10) / 10
}
