import { useEffect, useRef } from 'react'
import { GATE } from '../lore/telegram.ts'

/** The plate, drawn twice: once as it sits in the dark, once as it throws a headlight back. */
function Plate({ lit }: { lit: boolean }) {
  const ink = lit ? '#fff6dc' : '#4a4941'
  return (
    <g>
      <rect x="4" y="4" width="112" height="332" rx="10" fill={lit ? '#2f6250' : '#0d1512'} />
      <rect x="11" y="11" width="98" height="318" rx="6" fill="none" stroke={ink} strokeWidth="3" opacity={lit ? 1 : 0.55} />
      <text x="60" y="56" textAnchor="middle" fill={ink} fontSize="24" fontWeight="700" letterSpacing="5" opacity={lit ? 1 : 0.7}>
        {GATE.marker.word}
      </text>
      {[...GATE.marker.number].map((digit, i) => (
        <text key={i} x="60" y={140 + i * 82} textAnchor="middle" fill={ink} fontSize="96" fontWeight="800" opacity={lit ? 1 : 0.72}>
          {digit}
        </text>
      ))}
    </g>
  )
}

/**
 * The 404 itself: a Route 66 mile marker standing in the foreground of the ruined street. Its
 * reflective plate stays dark until the visitor's headlight comes near it, then flares, the way road
 * signs do. On a touch screen there is no headlight; a passing car lights it now and then.
 */
export function MileMarker() {
  const root = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    let centre = { x: 0, y: 0 }
    const measure = (): void => {
      const box = el.getBoundingClientRect()
      centre = { x: box.left + box.width / 2, y: box.top + box.height * 0.3 }
    }
    measure()
    let frame = 0
    const onMove = (event: PointerEvent): void => {
      if (frame || event.pointerType === 'touch') return
      const { clientX, clientY } = event
      frame = requestAnimationFrame(() => {
        frame = 0
        const near = Math.max(0, 1 - Math.hypot(clientX - centre.x, clientY - centre.y) / Math.max(360, window.innerWidth * 0.3))
        el.style.setProperty('--flare', (near ** 1.5).toFixed(3))
      })
    }
    window.addEventListener('resize', measure)
    window.addEventListener('pointermove', onMove)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('pointermove', onMove)
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <svg ref={root} className="marker" viewBox="0 0 120 760" aria-hidden="true">
      <defs>
        <linearGradient id="marker-post" x1="0" x2="1">
          <stop offset="0" stopColor="#0b0a09" />
          <stop offset="0.4" stopColor="#5a5046" />
          <stop offset="1" stopColor="#0b0a09" />
        </linearGradient>
        <linearGradient id="marker-rust" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7a3f1d" stopOpacity="0.85" />
          <stop offset="1" stopColor="#7a3f1d" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* A steel post under the plate, into the ground below the frame, with its clamp. */}
      <rect x="44" y="320" width="32" height="440" fill="url(#marker-post)" />
      <rect x="40" y="338" width="40" height="10" rx="2" fill="#2a251f" />
      <g className="marker__dark">
        <Plate lit={false} />
      </g>
      <g className="marker__lit">
        <Plate lit />
      </g>
      {/* Bolts, the lower one weeping rust down the post, and two old bullet holes. */}
      <circle cx="60" cy="22" r="3.2" fill="#2a2420" />
      <circle cx="60" cy="318" r="3.2" fill="#2a2420" />
      <path d="M58 321 Q56 350 59 380 L61 380 Q63 350 62 321 Z" fill="url(#marker-rust)" />
      <circle cx="88" cy="196" r="3.6" fill="#050404" stroke="#8d8672" strokeWidth="1.2" />
      <circle cx="31" cy="262" r="2.8" fill="#050404" stroke="#8d8672" strokeWidth="1" />
    </svg>
  )
}
