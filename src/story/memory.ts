// What the town remembers about this visitor, kept only in their own browser.
// Storage can be unavailable (private mode, blocked site data), so every access is guarded.

const KEY = 'hollow-mile'

export interface Memory {
  /** How many times this browser has arrived at a broken road, including now. */
  readonly visits: number
  readonly escaped: boolean
  /** Notes this visitor left in the register. */
  readonly notes: readonly string[]
}

const EMPTY: Memory = { visits: 0, escaped: false, notes: [] }

function isMemory(value: unknown): value is Memory {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return (
    typeof record.visits === 'number' &&
    typeof record.escaped === 'boolean' &&
    Array.isArray(record.notes) &&
    record.notes.every((note) => typeof note === 'string')
  )
}

export function readMemory(): Memory {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return isMemory(parsed) ? parsed : EMPTY
  } catch {
    return EMPTY
  }
}

export function writeMemory(update: (memory: Memory) => Memory): Memory {
  const next = update(readMemory())
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // The town simply forgets; the experience still works.
  }
  return next
}
