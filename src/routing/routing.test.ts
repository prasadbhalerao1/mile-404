import { describe, expect, it } from 'vitest'
import { isRealRoute, normalizePath } from './routes.ts'
import { readArrivalRoute } from './arrival.ts'
import { editDistance, suggestRoute } from './suggest.ts'

describe('real routes', () => {
  it.each(['/', '/diner', '/diner/', '/DINER', '/motel/index.html', '/map', '/visitors'])(
    '%s is a real page',
    (path) => expect(isRealRoute(path)).toBe(true),
  )

  it.each(['/404', '/200', '/home/home', '/diner/menu', '/deep/path/that/does/not/exist', '/index'])(
    '%s is a road into the 404',
    (path) => expect(isRealRoute(path)).toBe(false),
  )

  it('normalizes trailing slashes and index files', () => {
    expect(normalizePath('/diner///')).toBe('/diner')
    expect(normalizePath('/index.html')).toBe('/')
  })
})

describe('arrival route', () => {
  it('decodes escapes and keeps the road readable', () => {
    expect(readArrivalRoute('/blog/my%20cat').display).toBe('/blog/my cat')
  })

  it('survives malformed escapes', () => {
    expect(readArrivalRoute('/%E0%A4%A').display).toBe('/%E0%A4%A')
  })

  it('strips control and bidi-override characters', () => {
    expect(readArrivalRoute('/evil%E2%80%AEtxt.exe%00').display).toBe('/eviltxt.exe')
  })

  it('keeps markup as plain text for React to escape', () => {
    expect(readArrivalRoute('/%3Cimg%20src=x%20onerror=alert(1)%3E').display).toBe(
      '/<img src=x onerror=alert(1)>',
    )
  })

  it('truncates very long roads', () => {
    const road = readArrivalRoute(`/${'a'.repeat(500)}`).display
    expect(road.length).toBe(96)
    expect(road.endsWith('…')).toBe(true)
  })

  it('splits lowercased segments', () => {
    expect(readArrivalRoute('/Deep//Secret/Archive/').segments).toEqual(['deep', 'secret', 'archive'])
  })
})

describe('suggestions', () => {
  it('measures transpositions as one edit', () => {
    expect(editDistance('motle', 'motel')).toBe(1)
  })

  it.each([
    [['motell'], '/motel'],
    [['maaap'], '/map'],
    [['diner', 'menu-1961'], '/diner'],
    [['guestbook'], '/visitors'],
    [['blog', 'coffee-recipes'], '/diner'],
  ])('%j suggests %s', (segments, expected) => {
    expect(suggestRoute(segments)?.route.path).toBe(expected)
  })

  it('suggests nothing for noise', () => {
    expect(suggestRoute(['qwzx', '9f8a7'])).toBeNull()
  })
})

describe('suggestRoute confidence floor', () => {
  it('ignores coincidences but keeps real typos', () => {
    expect(suggestRoute(['back', 'test'])).toBeNull()
    expect(suggestRoute(['motell'])?.route.path).toBe('/motel')
    expect(suggestRoute(['mapp'])?.route.path).toBe('/map')
  })
})
