// The town's 3D (several megabytes) loads once the visitor shows they are here: a pointer, a key,
// a touch, a scroll. Someone who glances at a 404 and takes the Road home never pays for it.
// Without any of those, it starts on its own after a few seconds, except on slow or metered
// connections, where it waits for the visitor.

const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel', 'scroll', 'focusin'] as const
const FALLBACK_MS = 3500

function metered(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return Boolean(connection?.saveData) || /(^|-)(2g|3g)$/.test(connection?.effectiveType ?? '')
}

export function whenEngaged(): Promise<void> {
  return new Promise((resolve) => {
    let timer = 0
    const go = (): void => {
      for (const name of EVENTS) window.removeEventListener(name, go, true)
      window.clearTimeout(timer)
      resolve()
    }
    for (const name of EVENTS) window.addEventListener(name, go, { capture: true, passive: true })
    if (!metered()) timer = window.setTimeout(go, FALLBACK_MS)
    else {
      // Waiting on the visitor: say so, rather than seeming to load forever.
      for (const boot of document.querySelectorAll('.boot')) boot.textContent = 'Tap or press any key to tune in'
    }
  })
}
