import { describe, expect, it } from 'vitest'
import { INITIAL_STORY, NOTE_LIMIT, canEnter, objective, objectiveTarget, storyReducer, type StoryEvent, type StoryState } from './story.ts'

const play = (...events: StoryEvent[]): StoryState => events.reduce(storyReducer, INITIAL_STORY)

describe('story', () => {
  it('starts in the intro and arrives after it', () => {
    expect(INITIAL_STORY.act).toBe('intro')
    expect(play({ type: 'introDone' }).act).toBe('arrival')
  })

  it('walks the objectives in order', () => {
    const arrived = play({ type: 'introDone' })
    expect(objective(arrived)).toMatch(/Diner/)
    const ate = storyReducer(arrived, { type: 'visited', place: 'diner' })
    expect(objective(ate)).toMatch(/40\.4/)
    const heard = storyReducer(ate, { type: 'heardJune' })
    expect(objective(heard)).toMatch(/register/)
    const signed = storyReducer(heard, { type: 'signed', note: 'hello' })
    expect(objective(signed)).toMatch(/Room 404/)
    expect(objective(storyReducer(signed, { type: 'twistSeen' }))).toMatch(/red/)
  })

  it('keeps Room 404 locked until the register is signed', () => {
    expect(canEnter(play({ type: 'introDone' }), 'room404')).toBe(false)
    expect(canEnter(play({ type: 'signed', note: '' }), 'room404')).toBe(true)
    expect(canEnter(INITIAL_STORY, 'diner')).toBe(true)
  })

  it('trims and caps the note', () => {
    expect(play({ type: 'signed', note: '  hi  ' }).note).toBe('hi')
    expect(play({ type: 'signed', note: 'x'.repeat(500) }).note).toHaveLength(NOTE_LIMIT)
  })

  it('only lets night fall after arrival', () => {
    expect(play({ type: 'twistSeen' }).act).toBe('intro')
    expect(play({ type: 'introDone' }, { type: 'twistSeen' }).act).toBe('night')
  })

  it('points the guide at the current objective', () => {
    const arrived = play({ type: 'introDone' })
    expect(objectiveTarget(INITIAL_STORY)).toBeNull()
    expect(objectiveTarget(arrived)).toBe('diner')
    expect(objectiveTarget(storyReducer(arrived, { type: 'twistSeen' }))).toBe('ramp')
  })

  it('records each place once', () => {
    const state = play({ type: 'visited', place: 'diner' }, { type: 'visited', place: 'diner' })
    expect(state.visited).toEqual(['diner'])
  })
})
