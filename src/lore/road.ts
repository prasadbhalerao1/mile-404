// The visitor's missing path, translated into the road they drove in on:
// "/asdfgh" → "ASDFGH ROAD", "/blog/my-cat" → "BLOG ROAD · MY CAT LANE".

const SUFFIXES = ['ROAD', 'LANE', 'DRIVE', 'AVENUE'] as const
const MAX_SEGMENTS = SUFFIXES.length
const MAX_WORDS_LENGTH = 22
export const UNNAMED_ROAD = 'UNNAMED ROAD'

function toWords(segment: string): string {
  const words = segment
    .replace(/[-_.+~]+/g, ' ')
    .replace(/[^\p{L}\p{N} ]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase()
  return words.length > MAX_WORDS_LENGTH ? `${words.slice(0, MAX_WORDS_LENGTH - 1).trimEnd()}…` : words
}

/** Road names for each path segment, in order. Empty when nothing nameable survives. */
export function roadParts(segments: readonly string[]): string[] {
  return segments
    .map(toWords)
    .filter(Boolean)
    .slice(0, MAX_SEGMENTS)
    .map((words, index) => `${words} ${SUFFIXES[index] ?? 'ROAD'}`)
}

export function roadName(segments: readonly string[]): string {
  const parts = roadParts(segments)
  return parts.length ? parts.join(' · ') : UNNAMED_ROAD
}
