import { REAL_ROUTES, type RealRoute } from './routes.ts'

// "It knows the way back": guess which real page a lost visitor meant.
// Suggestions only ever come from REAL_ROUTES, so this can never become an open redirect.

export interface Suggestion {
  readonly route: RealRoute
  /** 1 = exact word match, lower = fuzzier. */
  readonly confidence: number
}

/** Optimal string alignment distance (Levenshtein plus adjacent transpositions). */
export function editDistance(a: string, b: string): number {
  const rows = a.length + 1
  const cols = b.length + 1
  const d: number[][] = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  )
  const at = (i: number, j: number): number => d[i]?.[j] ?? Number.POSITIVE_INFINITY

  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, at(i - 2, j - 2) + 1)
      }
      d[i]![j] = best
    }
  }
  return at(rows - 1, cols - 1)
}

function tokenize(segments: readonly string[]): string[] {
  return segments
    .flatMap((segment) => segment.split(/[-_.+\s]+/))
    .map((token) => token.replace(/[^a-z0-9]/g, ''))
    .filter((token) => token.length >= 2)
}

/** "maaap" → "map", "motell" → "motel": stretched letters are a common slip. */
const squeeze = (word: string): string => word.replace(/(.)\1+/g, '$1')

function scoreToken(token: string, keyword: string): number {
  if (token === keyword) return 1
  const distance = Math.min(editDistance(token, keyword), editDistance(squeeze(token), squeeze(keyword)))
  const allowed = keyword.length <= 4 ? 1 : 2
  if (distance > allowed) return 0
  return 0.9 - distance / (keyword.length + 2)
}

/** Below this a match is a coincidence ("test" is two edits from "guest"), not a typo. */
const MIN_CONFIDENCE = 0.65

export function suggestRoute(segments: readonly string[]): Suggestion | null {
  const tokens = tokenize(segments)
  let best: Suggestion | null = null

  for (const route of REAL_ROUTES) {
    for (const token of tokens) {
      for (const keyword of route.keywords) {
        const confidence = scoreToken(token, keyword)
        if (confidence >= MIN_CONFIDENCE && confidence > (best?.confidence ?? 0)) best = { route, confidence }
      }
    }
  }
  return best
}
