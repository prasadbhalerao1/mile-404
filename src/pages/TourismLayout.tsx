import type { ReactNode } from 'react'
import { REAL_ROUTES, normalizePath } from '../routing/routes.ts'
import { readMemory } from '../story/memory.ts'
import './tourism.css'

interface TourismLayoutProps {
  readonly children: ReactNode
}

export function TourismLayout({ children }: TourismLayoutProps) {
  const current = normalizePath(window.location.pathname)
  // One more visitor, one fewer resident. Nobody explains it.
  const population = readMemory().escaped ? '1,213' : '1,214'

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="tourism-header">
        <a className="tourism-header__brand" href="/">
          Hollow Mile
        </a>
        <nav aria-label="Hollow Mile">
          <ul className="tourism-nav">
            {REAL_ROUTES.map((route) => (
              <li key={route.path}>
                <a href={route.path} aria-current={route.path === current ? 'page' : undefined}>
                  {route.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="main" className="tourism-main">
        {children}
      </main>
      <footer className="tourism-footer">
        <p>Hollow Mile Tourism Bureau · Est. 1958 · Pop. {population}</p>
      </footer>
    </>
  )
}
