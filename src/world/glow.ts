// Everything that lights up at dusk registers here; Night drives it from one frame loop, so the
// town's signs and windows come on in a staged order without any React re-renders.

type Apply = (night: number, time: number) => void

const items = new Set<Apply>()

export function registerGlow(apply: Apply): () => void {
  items.add(apply)
  return () => items.delete(apply)
}

export function applyGlow(night: number, time: number): void {
  for (const apply of items) apply(night, time)
}

/** 0 by day, rising to 1 once dusk reaches this item's turn, with a brief stutter as it strikes. */
export function strike(night: number, delay: number, time: number, seed = 0): number {
  const start = 0.12 + delay * 0.1
  const t = Math.min(1, Math.max(0, (night - start) / 0.1))
  if (t > 0 && t < 1) return Math.sin(time * 40 + seed * 7) > 0.2 ? t : t * 0.2
  return t
}
