// The broken roads this browser has come in on, oldest first. Only the 404 reads or writes it,
// and only to this visitor's own localStorage.

const KEY = 'hollow-mile-roads'
const MAX = 24

export function readRoads(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string').slice(-MAX) : []
  } catch {
    return []
  }
}

/** Records this road (once) and returns every road so far, including it. */
export function recordRoad(road: string): string[] {
  const roads = readRoads()
  if (!roads.includes(road)) roads.push(road)
  try {
    localStorage.setItem(KEY, JSON.stringify(roads.slice(-MAX)))
  } catch {
    // Private mode: the town forgets, which is its own kind of haunting.
  }
  return roads
}

const FRAGMENTS_KEY = 'hollow-mile-fragments'

export function readFragments(): number[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(FRAGMENTS_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((v): v is number => Number.isInteger(v)) : []
  } catch {
    return []
  }
}

export function recordFragment(index: number): number[] {
  const found = readFragments()
  if (!found.includes(index)) found.push(index)
  try {
    localStorage.setItem(FRAGMENTS_KEY, JSON.stringify(found))
  } catch {
    // Not remembered; still heard.
  }
  return found
}
