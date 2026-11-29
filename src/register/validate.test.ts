import { describe, expect, it } from 'vitest'
import { clean, validate } from './validate.ts'

const reason = (message: string, name = ''): string => {
  const verdict = validate(name, message)
  return verdict.ok ? 'ok' : verdict.reason
}

describe('clean', () => {
  it('removes bidirectional overrides and zero-width characters', () => {
    expect(clean('a\u202Eb\u200Bc')).toBe('a b c')
  })

  it('keeps emoji sequences whole', () => {
    expect(clean('👨\u200D👩\u200D👧')).toBe('👨\u200D👩\u200D👧')
  })

  it('caps stacked combining marks', () => {
    expect([...clean('e\u0301\u0301\u0301\u0301')].length).toBe(3)
  })
})

describe('validate', () => {
  it('accepts an ordinary note and fills in a name', () => {
    expect(validate('', "Don't stay after dark.")).toEqual({ ok: true, name: 'a traveller', message: "Don't stay after dark." })
  })

  it('treats invisible and mark-only notes as blank', () => {
    for (const blank of ['', '   ', '\u3164', '\u2800\u2800', '\u115F\u1160', '\u0301']) expect(reason(blank)).toBe('empty')
  })

  it('refuses addresses in their disguises', () => {
    for (const link of ['www.example.com', 'go to evil.to', 'evil。com', 'https://x', 'evil . ru']) expect(reason(link)).toBe('link')
  })

  it('counts length in characters, not code units', () => {
    expect(reason('👻🌵'.repeat(70))).toBe('ok')
    expect(reason('👻🌵'.repeat(70) + '!')).toBe('too-long')
  })

  it('stops spelled-out and spaced-out abuse without catching innocent words', () => {
    expect(reason('n.a.z.i')).toBe('blocked')
    expect(reason('k y s')).toBe('blocked')
    for (const fine of ['grapes and a therapist', 'spicy food', 'fire retardant', 'a telegram from 1961']) expect(reason(fine)).toBe('ok')
  })

  it('refuses a stuck key', () => {
    expect(reason('aaaaaaaaaa')).toBe('repetitive')
  })
})
