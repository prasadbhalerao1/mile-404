// The film's sound as in-memory blobs. Remotion seeks its audio, and a host that answers range
// requests with a plain 200 (Cloudflare Pages does, for these files) makes media unseekable. A
// blob URL is always seekable. The files are small and fetched while the gate is showing.

export const FILM_AUDIO = [
  '/audio/sfx/drone.mp3',
  '/audio/sfx/projector.mp3',
  '/audio/sfx/stamp.mp3',
  '/audio/sfx/static.mp3',
  '/audio/sfx/tick.mp3',
  '/audio/voice/J1.mp3',
  '/audio/voice/R1.mp3',
  '/audio/voice/R2.mp3',
] as const

const blobs = new Map<string, string>()
let started = false

export function preloadFilmAudio(): void {
  if (started) return
  started = true
  for (const url of FILM_AUDIO) {
    void fetch(url)
      .then((response) => (response.ok ? response.blob() : null))
      .then((blob) => blob && blobs.set(url, URL.createObjectURL(blob)))
      .catch(() => undefined)
  }
}

// Frozen when the film starts, so a blob arriving mid-film never swaps (and restarts) a sound.
let frozen: Map<string, string> | null = null
export function freezeFilmAudio(): void {
  frozen = new Map(blobs)
}

/** The blob for a film sound if it was ready when the film began, otherwise the plain URL. */
export const filmAudio = (url: string): string => (frozen ?? blobs).get(url) ?? url
