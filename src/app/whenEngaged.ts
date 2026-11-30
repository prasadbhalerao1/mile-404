// When the town's code and 3D (several megabytes) start loading. On a normal connection: at once,
// so the gate is up immediately and the film can start the moment it is clicked. On a slow or
// metered connection: only once the visitor shows they are here (a pointer, a key, a touch, a
// scroll), so someone who just reads the 404 and takes the Road home never pays for it.

const EVENTS = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel', 'scroll', 'focusin'] as const
const FALLBACK_MS = 0

function metered(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
  return Boolean(connection?.saveData) || /(^|-)(2g|3g)$/.test(connection?.effectiveType ?? '')
}

/** `fallback`: ms after which it resolves anyway (normal connections only). */
export function whenEngaged(fallback = FALLBACK_MS): Promise<void> {
  return new Promise((resolve) => {
    let timer = 0
    const go = (): void => {
      for (const name of EVENTS) window.removeEventListener(name, go, true)
      window.clearTimeout(timer)
      resolve()
    }
    for (const name of EVENTS) window.addEventListener(name, go, { capture: true, passive: true })
    if (!metered()) timer = window.setTimeout(go, fallback)
    else {
      // Waiting on the visitor: say so, rather than seeming to load forever.
      for (const boot of document.querySelectorAll('.boot')) boot.textContent = 'Tap or press any key to tune in'
    }
  })
}
