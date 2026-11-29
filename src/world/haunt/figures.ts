// The townspeople: faceless 1961 Sunday-best silhouettes, built from the architecture kit.
// Feet at the origin, facing +z. Each is one merged geometry, drawn instanced.

import type { BufferGeometry } from 'three'
import { Kit } from '../architecture/kit.ts'

export type FigureKind = 'man' | 'woman' | 'child'

const CLOTH = '#1b1a19'
// Pale, so the blank faces and hands catch any light in the dark.
const SKIN = '#d9d3c5'
const HAT = '#121111'

function man(k: Kit): void {
  for (const x of [-0.1, 0.1]) k.box('trim', x, 0.43, 0, 0.15, 0.86, 0.17, CLOTH)
  // A long overcoat, narrower at the shoulders than the hem.
  k.cylinder('trim', 0, 1.2, 0, 0.27, 0.86, CLOTH, 10, 0.22)
  k.box('trim', 0, 1.58, 0, 0.5, 0.14, 0.26, CLOTH)
  // Arms hanging straight down: they never gesture.
  for (const x of [-0.28, 0.28]) k.box('trim', x, 1.22, 0, 0.11, 0.7, 0.13, CLOTH)
  k.cylinder('trim', 0, 1.69, 0, 0.06, 0.1, SKIN, 8)
  // A smooth head with no face at all.
  k.cylinder('trim', 0, 1.83, 0, 0.11, 0.24, SKIN, 10, 0.1)
  // Fedora: brim and crown.
  k.cylinder('trim', 0, 1.95, 0, 0.21, 0.025, HAT, 14)
  k.cylinder('trim', 0, 2.02, 0, 0.12, 0.12, HAT, 12, 0.11)
}

function woman(k: Kit): void {
  for (const x of [-0.08, 0.08]) k.box('trim', x, 0.25, 0, 0.09, 0.5, 0.1, SKIN)
  // A 1950s full skirt and a fitted top.
  k.cylinder('trim', 0, 0.78, 0, 0.34, 0.62, CLOTH, 14, 0.15)
  k.cylinder('trim', 0, 1.28, 0, 0.16, 0.42, CLOTH, 10, 0.19)
  for (const x of [-0.22, 0.22]) k.box('trim', x, 1.16, 0, 0.08, 0.58, 0.09, CLOTH)
  k.cylinder('trim', 0, 1.55, 0, 0.05, 0.1, SKIN, 8)
  k.cylinder('trim', 0, 1.68, 0, 0.1, 0.22, SKIN, 10, 0.09)
  // A small cloche hat.
  k.cylinder('trim', 0, 1.79, 0, 0.13, 0.08, HAT, 12, 0.1)
}

function child(k: Kit): void {
  for (const x of [-0.07, 0.07]) k.box('trim', x, 0.27, 0, 0.09, 0.54, 0.1, CLOTH)
  k.cylinder('trim', 0, 0.75, 0, 0.17, 0.44, CLOTH, 10, 0.14)
  for (const x of [-0.18, 0.18]) k.box('trim', x, 0.74, 0, 0.07, 0.42, 0.08, CLOTH)
  k.cylinder('trim', 0, 1.08, 0, 0.1, 0.2, SKIN, 10, 0.09)
}

const BUILD: Record<FigureKind, (k: Kit) => void> = { man, woman, child }

const cache = new Map<FigureKind, BufferGeometry>()

export function figureGeometry(kind: FigureKind): BufferGeometry {
  let geometry = cache.get(kind)
  if (!geometry) {
    const k = new Kit()
    BUILD[kind](k)
    geometry = k.merged().get('trim')!
    cache.set(kind, geometry)
  }
  return geometry
}
