import { describe, expect, it } from 'vitest'
import { INITIAL_WELCOME, canEnterWelcome, welcomeObjective, welcomeReducer, welcomeTarget, type WelcomeEvent } from './welcome.ts'

const play = (...events: WelcomeEvent[]) => events.reduce(welcomeReducer, INITIAL_WELCOME)

describe('The Welcome Never Ends', () => {
  it('runs arrival → three missions → homecoming → home', () => {
    const end = play(
      { type: 'introDone' },
      { type: 'projectorRolls' },
      { type: 'projectorStopped' },
      { type: 'tuned' },
      { type: 'transmitterCut' },
      { type: 'signed', note: 'I turned it all off.' },
      { type: 'signCut' },
      { type: 'arrivedHome' },
    )
    expect(end.stage).toBe('home')
    expect(end.note).toBe('I turned it all off.')
    expect(welcomeObjective(end)).toBe('YOU ARE HOME.')
  })

  it('needs the dial on 40.4 before the transmitter can be cut', () => {
    const s = play({ type: 'introDone' }, { type: 'projectorRolls' }, { type: 'projectorStopped' }, { type: 'transmitterCut' })
    expect(s.stage).toBe('deadAir')
  })

  it('needs the register signed before the sign can be cut', () => {
    const s = play({ type: 'introDone' }, { type: 'projectorRolls' }, { type: 'projectorStopped' }, { type: 'tuned' }, { type: 'transmitterCut' }, { type: 'signCut' })
    expect(s.stage).toBe('noVacancy')
    expect(welcomeTarget(s)).toBe('register')
    expect(canEnterWelcome(s, 'disconnect')).toBe(false)
    expect(canEnterWelcome(s, 'register')).toBe(true)
  })

  it('ignores events out of order', () => {
    const s = play({ type: 'introDone' }, { type: 'projectorStopped' }, { type: 'arrivedHome' })
    expect(s.stage).toBe('arrival')
  })

  it('only opens the place the mission needs', () => {
    const s = play({ type: 'introDone' }, { type: 'projectorRolls' })
    expect(canEnterWelcome(s, 'drivein')).toBe(true)
    expect(canEnterWelcome(s, 'radio')).toBe(false)
    expect(canEnterWelcome(s, 'diner')).toBe(false)
  })
})
