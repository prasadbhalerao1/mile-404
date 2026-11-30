import { describe, expect, it } from 'vitest'
import { readArrivalRoute } from '../routing/arrival.ts'
import { UNNAMED_ROAD, roadName } from './road.ts'

const road = (path: string) => roadName(readArrivalRoute(path).segments)

describe('road names', () => {
  it.each([
    ['/asdfgh', 'ASDFGH ROAD'],
    ['/blog/my-cat', 'BLOG ROAD · MY CAT LANE'],
    ['/products/old_page.2019', 'PRODUCTS ROAD · OLD PAGE 2019 LANE'],
    ['/a/b/c/d/e', 'A ROAD · B LANE · C DRIVE · D AVENUE'],
    ['/404', '404 ROAD'],
    ['/caf%C3%A9', 'CAFÉ ROAD'],
  ])('%s → %s', (path, expected) => {
    expect(road(path)).toBe(expected)
  })

  it('drops markup characters instead of displaying them', () => {
    expect(road('/%3Cimg%20src=x%20onerror=alert(1)%3E')).toBe('IMG SRCX ONERRORALERT1 ROAD')
  })

  it('falls back when nothing nameable is left', () => {
    expect(road('/%25%25%25/!!!')).toBe(UNNAMED_ROAD)
  })

  it('keeps long names short enough for a road sign', () => {
    expect(road(`/${'x'.repeat(200)}`)).toBe(`${'X'.repeat(21)}… ROAD`)
  })
})

import { helpLanguage } from './help.ts'

describe('helpLanguage', () => {
  it('picks the first preferred language with a translation, and none for English', () => {
    expect(helpLanguage(['ja-JP', 'en'])).toBe('ja')
    expect(helpLanguage(['en-GB', 'es'])).toBeNull()
    expect(helpLanguage(['xx', 'hi-IN'])).toBe('hi')
    expect(helpLanguage(['xx'])).toBeNull()
  })
})
