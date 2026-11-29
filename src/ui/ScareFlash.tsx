import { useEffect, useState } from 'react'
import { scareFlash } from '../world/haunt/scares.ts'
import './scareFlash.css'

/** The pale face at the diner glass: a fifth of a second, drawn, not photographed. */
export function ScareFlash() {
  const [shown, setShown] = useState(0)
  useEffect(() => scareFlash.on(() => setShown((n) => n + 1)), [])
  useEffect(() => {
    if (!shown) return
    const timer = window.setTimeout(() => setShown(0), 260)
    return () => window.clearTimeout(timer)
  }, [shown])
  if (!shown) return null
  return (
    <div className="scare-flash" aria-hidden="true">
      <svg viewBox="0 0 200 260" className="scare-flash__face">
        <defs>
          <radialGradient id="skin" cx="50%" cy="42%" r="60%">
            <stop offset="0" stopColor="#efe9dc" />
            <stop offset="0.7" stopColor="#b9b1a1" />
            <stop offset="1" stopColor="#3b3832" />
          </radialGradient>
          <filter id="smear">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" />
            <feDisplacementMap in="SourceGraphic" scale="9" />
          </filter>
        </defs>
        <g filter="url(#smear)">
          <ellipse cx="100" cy="125" rx="72" ry="100" fill="url(#skin)" />
          <ellipse cx="72" cy="112" rx="15" ry="20" fill="#050505" />
          <ellipse cx="128" cy="112" rx="15" ry="20" fill="#050505" />
          <ellipse cx="100" cy="182" rx="18" ry="26" fill="#0a0908" />
        </g>
      </svg>
    </div>
  )
}
