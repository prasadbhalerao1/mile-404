import { describe, expect, it } from 'vitest'
import { LINE_TEXT } from '../lore/lines.ts'

// Every sound the code asks for must exist on disk: a missing file would fail silently in the
// browser (the engine returns 0 and plays nothing), so it fails here instead.

const files = new Set(Object.keys(import.meta.glob('/public/audio/**/*.mp3')).map((path) => path.replace('/public', '')))
const code = Object.entries(import.meta.glob<string>('/src/**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }))
  .filter(([path]) => !path.endsWith('.test.ts'))
  .map(([, source]) => source)
  .join('\n')

const referenced = new Set<string>()
for (const [, name] of code.matchAll(/\bW\('([a-z0-9-]+)'\)/g)) referenced.add(`/audio/world/${name}.mp3`)
for (const [, name] of code.matchAll(/\bSFX\('([a-z0-9-]+)'\)/g)) referenced.add(`/audio/sfx/${name}.mp3`)
for (const [, name] of code.matchAll(/playEffect\('([a-z0-9-]+)'/g)) referenced.add(`/audio/sfx/${name}.mp3`)
for (const [path] of code.matchAll(/\/audio\/(?:sfx|world|voice)\/[a-zA-Z0-9-]+\.mp3/g)) referenced.add(path)
// Collisions pick one of these by material.
for (const material of ['metal', 'wall', 'wood', 'plastic', 'clang']) referenced.add(`/audio/sfx/hit-${material}.mp3`)

describe('audio files', () => {
  it('has a recording for every spoken line', () => {
    expect(Object.keys(LINE_TEXT).filter((id) => !files.has(`/audio/voice/${id}.mp3`))).toEqual([])
  })

  it('has every sound the code plays', () => {
    expect(referenced.size).toBeGreaterThan(20)
    expect([...referenced].filter((path) => !files.has(path))).toEqual([])
  })

  it('has the payphone copy of the line it plays down the wire', () => {
    expect(files.has('/audio/world/phone-N2.mp3')).toBe(true)
  })
})
