// Self-hosted, open-licence (OFL) type. Overpass is derived from Highway Gothic, the US road-sign face.
import '@fontsource-variable/overpass'
import '@fontsource/alfa-slab-one'
import '@fontsource/yellowtail'
import '@fontsource/courier-prime'
import '@fontsource-variable/caveat'

/** Resolve once the faces painted onto 3D signs are ready, so canvas lettering never falls back. */
export function signFontsReady(): Promise<unknown> {
  return Promise.all(
    ['64px "Alfa Slab One"', '64px "Yellowtail"', '64px "Overpass Variable"', '700 64px "Caveat Variable"'].map((font) => document.fonts.load(font)),
  )
}
