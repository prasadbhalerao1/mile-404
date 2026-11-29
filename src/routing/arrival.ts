// The broken URL is the road the visitor drove in on. It is untrusted input:
// it is only ever rendered as text, and is cleaned so it cannot spoof the page.

const MAX_LENGTH = 96

// C0/C1 control characters, plus bidi overrides that could visually reverse text.
// oxlint-disable-next-line no-control-regex -- matching control characters is the point
const UNSAFE_CHARACTERS = /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    // Malformed escapes like "/%E0%A4%A" are still a road; show them raw.
    return value
  }
}

export interface ArrivalRoute {
  /** Cleaned, truncated, safe to display as text. */
  readonly display: string
  /** Lowercased path segments, for suggestions and lore triggers. */
  readonly segments: readonly string[]
}

export function readArrivalRoute(pathname: string): ArrivalRoute {
  const cleaned = safeDecode(pathname).replace(UNSAFE_CHARACTERS, '').replace(/\s+/g, ' ')
  const withSlash = cleaned.startsWith('/') ? cleaned : `/${cleaned}`
  const display =
    withSlash.length > MAX_LENGTH ? `${withSlash.slice(0, MAX_LENGTH - 1)}…` : withSlash

  const segments = withSlash
    .toLowerCase()
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean)

  return { display, segments }
}
