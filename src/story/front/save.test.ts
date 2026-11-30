import { afterEach, describe, expect, it } from 'vitest'
import { clearRun, readRun, writeRun } from './save.ts'
import { INITIAL_WELCOME, welcomeReducer } from './welcome.ts'

const store = new Map<string, string>()
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) },
})

describe('the saved run', () => {
  afterEach(() => store.clear())

  it('round-trips a resumable stage and ignores the rest', () => {
    writeRun({ stage: 'deadAir', tuned: false, signed: false, note: '' })
    expect(readRun()?.stage).toBe('deadAir')
    writeRun({ stage: 'arrival', tuned: false, signed: false, note: '' })
    expect(readRun()?.stage).toBe('deadAir')
    clearRun()
    expect(readRun()).toBeNull()
  })

  it('rejects impossible or foreign saves', () => {
    store.set('hollow-mile-run', JSON.stringify({ v: 1, stage: 'noVacancy', tuned: false, signed: false, note: '' }))
    expect(readRun()).toBeNull()
    store.set('hollow-mile-run', JSON.stringify({ v: 9, stage: 'deadAir' }))
    expect(readRun()).toBeNull()
    store.set('hollow-mile-run', '{not json')
    expect(readRun()).toBeNull()
  })

  it('is only accepted before the story begins', () => {
    const saved = { stage: 'noVacancy' as const, tuned: true, signed: false, note: '' }
    expect(welcomeReducer(INITIAL_WELCOME, { type: 'resume', state: saved }).stage).toBe('noVacancy')
    const playing = welcomeReducer(INITIAL_WELCOME, { type: 'introDone' })
    expect(welcomeReducer(playing, { type: 'resume', state: saved }).stage).toBe('arrival')
  })
})
