import { voice } from '../../audio/voice.ts'
import { CONSOLE_TELEGRAM, HIDDEN_TITLES, pathAnswer } from '../../lore/scares.ts'
import { windowVisit } from '../../world/haunt/visit.ts'

/**
 * Small things the 404 does for visitors who poke at it: the tab keeps talking while they look
 * away, the developer console holds a telegram, and certain words typed into the address bar get
 * an answer. Returns a cleanup.
 */
export function startEasterEggs(path: string): () => void {
  const title = document.title
  let turn = 0
  let away = 0
  let visited = false
  const onVisibility = (): void => {
    document.title = document.hidden ? HIDDEN_TITLES[turn++ % HIDDEN_TITLES.length]! : title
    if (document.hidden) away = performance.now()
    // Gone more than 8 s: when they come back, someone is at the driver's window. Once a visit.
    else if (!visited && away && performance.now() - away > 8000) {
      visited = true
      windowVisit()
    }
  }
  document.addEventListener('visibilitychange', onVisibility)

  console.log(`%c${CONSOLE_TELEGRAM.join('\n')}`, 'font: 14px "Courier Prime", monospace; color: #e9dfc6; background: #1a1712; padding: 12px 16px; line-height: 1.6')

  const answer = pathAnswer(path)
  const timer = answer ? window.setTimeout(() => voice.caption(answer, 6500), 60_000) : 0
  // Someone asked for a 200. The town's voice, amused, a few seconds in.
  const twoHundred = /^\/200\/?$/.test(path) ? window.setTimeout(() => void voice.play('N8'), 9000) : 0

  return () => {
    document.removeEventListener('visibilitychange', onVisibility)
    document.title = title
    window.clearTimeout(timer)
    window.clearTimeout(twoHundred)
  }
}
