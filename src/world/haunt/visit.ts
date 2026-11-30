import { film } from '../film/drive.ts'

/** The tab-return visit: someone at the driver's window until the next blink. Not a scare. */
export const visit = { at: 0 }

/** The visitor came back to the tab: one of them is at the driver's window. Gone at the next blink. */
export function windowVisit(): void {
  if (film.active) return
  visit.at = performance.now()
}
