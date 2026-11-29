// The register's rules, shared by the Pages Function (which enforces them) and the page (which
// only uses them to show the same limits). Anything a visitor writes passes through `clean` first.

export const MESSAGE_LIMIT = 140
export const NAME_LIMIT = 24
export const PAGE_SIZE = 20
export const DEFAULT_NAME = 'a traveller'

/**
 * Normalises visitor text to one plain line: NFKC (so look-alike forms collapse), no control or
 * format characters (this removes bidirectional overrides and zero-width joiners), no stacked
 * combining marks, single spaces.
 */
export function clean(text: string): string {
  return text
    .normalize('NFKC')
    // Every control and format character goes, except a joiner inside an emoji sequence.
    .replace(/(?!\u200D)[\p{C}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(/(?<!\p{Extended_Pictographic}\uFE0F?)\u200D|\u200D(?!\p{Extended_Pictographic})/gu, '')
    // Hangul and Braille fillers draw nothing.
    .replace(/[\u115F\u1160\u3164\uFFA0\u2800]/gu, ' ')
    .replace(/(\p{M}{2})\p{M}+/gu, '$1')
    .replace(/\s+/gu, ' ')
    .trim()
}

/** Length as a reader counts it: code points, not UTF-16 units. */
export const length = (text: string): number => [...text].length

const LINK = /(https?:|www\.|:\/\/|\b[a-z0-9-]{2,}\s?\.\s?[a-z]{2,}\b)/i
const REPEATED = /(.)\1{7,}/u

// Stems matched inside the letters-only form of the text. Kept short and deliberate: the register
// is moderated by reports, this only stops the obvious.
const BLOCKED_STEMS = [
  'nigger', 'nigga', 'faggot', 'tranny', 'wetback', 'raghead', 'killyourself', 'hitler', 'siegheil',
  'porn', 'onlyfans', 'viagra', 'casino', 'bitcoin', 'whatsapp',
]
// Only blocked as whole words, so "grape", "therapist", "spicy" and "fire retardant" survive.
const BLOCKED_WORDS = new Set([
  'spic', 'fag', 'fags', 'kike', 'kikes', 'chink', 'chinks', 'kys', 'rape', 'raped', 'rapist', 'retard', 'retarded',
  'nazi', 'nazis', 'cum', 'sex', 'xxx', 'crypto',
])
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' }

function folded(text: string): { letters: string; words: string[] } {
  const lower = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[013457@$!]/g, (c) => LEET[c] ?? c)
  // "n.a.z.i" and "k y s" are read as the words they spell.
  const joined = lower.replace(/(?<=\b[a-z])[^a-z0-9]+(?=[a-z]\b)/g, '')
  return { letters: lower.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1'), words: joined.split(/[^a-z]+/).filter(Boolean) }
}

function blocked(text: string): boolean {
  const { letters, words } = folded(text)
  // Repeated letters are squeezed out of the stems too ("nigger" → "niger"), to match `letters`.
  if (BLOCKED_STEMS.some((stem) => stem.length > 3 && letters.includes(stem.replace(/(.)\1+/g, '$1')))) return true
  return words.some((word) => BLOCKED_WORDS.has(word))
}

export type Rejection = 'empty' | 'too-long' | 'name-too-long' | 'link' | 'blocked' | 'repetitive'

export type Verdict =
  | { readonly ok: true; readonly name: string; readonly message: string }
  | { readonly ok: false; readonly reason: Rejection }

export function validate(rawName: unknown, rawMessage: unknown): Verdict {
  const message = clean(typeof rawMessage === 'string' ? rawMessage : '')
  const name = clean(typeof rawName === 'string' ? rawName : '')
  // A note of nothing but marks or invisible characters is still a blank page.
  if (!/[\p{L}\p{N}\p{S}\p{P}]/u.test(message.replace(/\p{M}/gu, ''))) return { ok: false, reason: 'empty' }
  if (length(message) > MESSAGE_LIMIT) return { ok: false, reason: 'too-long' }
  if (length(name) > NAME_LIMIT) return { ok: false, reason: 'name-too-long' }
  // Ideographic full stops are dots too, as far as addresses go.
  const both = `${name} ${message}`.replace(/[\u3002\uFF61]/g, '.')
  if (LINK.test(both)) return { ok: false, reason: 'link' }
  if (REPEATED.test(both)) return { ok: false, reason: 'repetitive' }
  if (blocked(name) || blocked(message)) return { ok: false, reason: 'blocked' }
  return { ok: true, name: name || DEFAULT_NAME, message }
}

/** What the register says back, in the motel's voice. Never echoes the visitor's text. */
export const REJECTION_TEXT: Record<Rejection | 'rate' | 'duplicate' | 'full' | 'unavailable', string> = {
  empty: 'The page is still blank.',
  'too-long': `The line only holds ${MESSAGE_LIMIT} characters.`,
  'name-too-long': `Names in this register are ${NAME_LIMIT} characters or fewer.`,
  link: 'The register does not take addresses.',
  blocked: 'The desk clerk tore that page out.',
  repetitive: 'The pen skipped. Try writing it plainly.',
  rate: 'The ink needs a minute to dry. Try again shortly.',
  duplicate: 'You already wrote that tonight.',
  full: 'The register is full tonight. Try again later.',
  unavailable: 'The front desk is not answering.',
}

export interface RegisterEntry {
  readonly id: string
  readonly name: string
  readonly message: string
  /** Milliseconds since the epoch, set by the server. */
  readonly at: number
}

export interface RegisterPage {
  readonly entries: readonly RegisterEntry[]
  /** Pass back as `before` for the next older page; null when there is none. */
  readonly next: string | null
  readonly total?: number
}

export const isRequestId = (value: unknown): value is string => typeof value === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(value)
