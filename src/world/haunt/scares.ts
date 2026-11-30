// The bridge between the 404's scares in the world and the flash overlay on the page.

export const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const scareFlash = {
  darkListeners: new Set<(dark: boolean) => void>(),
  /** The whole town goes black (the crossroads blackout), or comes back. */
  dark(on: boolean): void {
    for (const listener of this.darkListeners) listener(on)
  },
  onDark(listener: (dark: boolean) => void): () => void {
    this.darkListeners.add(listener)
    return () => this.darkListeners.delete(listener)
  },
}
