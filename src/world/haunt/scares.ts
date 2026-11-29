// The bridge between the 404's scares in the world and the flash overlay on the page.

type Listener = () => void

export const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export const scareFlash = {
  listeners: new Set<Listener>(),
  /** The pale face, for a fifth of a second. */
  face(): void {
    for (const listener of this.listeners) listener()
  },
  on(listener: Listener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  },
}
