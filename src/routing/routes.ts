// The only real places in Hollow Mile. Everything else is a road into the 404.
// Shared by the client (suggestions) and vite.config.ts (dev/preview 404 status).

export interface RealRoute {
  readonly path: string
  readonly name: string
  /** Words a lost visitor might type when they meant this page. */
  readonly keywords: readonly string[]
}

export const REAL_ROUTES = [
  {
    path: '/',
    name: 'Tourism Bureau',
    keywords: ['home', 'index', 'welcome', 'tourism', 'bureau', 'start', 'main'],
  },
  {
    path: '/diner',
    name: "Bell's Diner",
    keywords: ['diner', 'food', 'menu', 'coffee', 'pie', 'eat', 'restaurant', 'breakfast', 'lunch', 'jukebox', 'cafe'],
  },
  {
    path: '/motel',
    name: 'Milepost Motel',
    keywords: ['motel', 'room', 'rooms', 'stay', 'hotel', 'sleep', 'vacancy', 'booking', 'book', 'reception', 'key'],
  },
  {
    path: '/map',
    name: 'Visitor Map',
    keywords: ['map', 'maps', 'directions', 'route', 'routes', 'road', 'roads', 'highway', 'where', 'location', 'find'],
  },
  {
    path: '/visitors',
    name: 'Visitor Register',
    keywords: ['visitors', 'visitor', 'guestbook', 'guests', 'guest', 'register', 'sign', 'people', 'names'],
  },
] as const satisfies readonly RealRoute[]

export type RealPath = (typeof REAL_ROUTES)[number]['path']

/** Strip trailing slashes and a trailing index.html so "/diner/" and "/diner/index.html" match "/diner". */
export function normalizePath(pathname: string): string {
  const withoutIndex = pathname.replace(/\/index\.html$/i, '/')
  const trimmed = withoutIndex.replace(/\/+$/, '')
  return trimmed === '' ? '/' : trimmed.toLowerCase()
}

export function isRealRoute(pathname: string): boolean {
  const normalized = normalizePath(pathname)
  return REAL_ROUTES.some((route) => route.path === normalized)
}
