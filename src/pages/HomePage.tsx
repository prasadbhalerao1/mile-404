import { useState } from 'react'
import { voice } from '../audio/voice.ts'
import { readMemory } from '../story/memory.ts'
import './home.css'

const POSTCARDS = [
  { href: '/diner', title: "Bell's Diner", line: 'Open 24 hours. Your table is always ready.', tone: 'red' },
  { href: '/motel', title: 'Milepost Motel', line: 'We have a room for everyone.', tone: 'green' },
  { href: '/map', title: 'Visitor Map', line: 'Every road leads somewhere in Hollow Mile.', tone: 'sky' },
  { href: '/visitors', title: 'Visitor Register', line: 'Sign your name. Everybody does.', tone: 'sun' },
] as const

/** The Tourism Bureau homepage: the town's sunny lie. After an escape it is very slightly different. */
export function HomePage() {
  const [memory] = useState(readMemory)
  const [playing, setPlaying] = useState(false)
  const visitors = memory.escaped ? '1,215' : '1,214'

  const playSignOff = async (): Promise<void> => {
    voice.setSound(true)
    setPlaying(true)
    await voice.play('J7')
    setPlaying(false)
  }

  return (
    <div className="home">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-hero__sun" aria-hidden="true" />
        <div className="home-hero__mesa" aria-hidden="true" />
        <p className="home-hero__kicker">Exit 404 · Interstate 40 · Est. 1958</p>
        <h1 id="home-title" className="home-hero__title">
          {memory.escaped ? 'Welcome back.' : 'Visit Hollow Mile.'}
        </h1>
        <p className="home-hero__tagline">America's little place to stop. You'll never want to leave.</p>
      </section>

      <section className="home-cards" aria-label="Places to visit">
        {POSTCARDS.map((card) => (
          <a key={card.href} className={`home-card home-card--${card.tone}`} href={card.href}>
            <span className="home-card__stamp" aria-hidden="true">
              4¢
            </span>
            <span className="home-card__title">{card.title}</span>
            <span className="home-card__line">{card.line}</span>
          </a>
        ))}
      </section>

      <section className="home-strip" aria-label="Town notices">
        <p className="home-counter">
          Visitors so far <strong>{visitors}</strong>
        </p>
        {memory.escaped ? (
          <button type="button" className="home-radio" onClick={() => void playSignOff()} disabled={playing}>
            📻 WHM 40.4 is still on the air
          </button>
        ) : (
          <p className="home-radio home-radio--quiet">📻 WHM 40.4 · Sunny skies today. Sunny skies tomorrow.</p>
        )}
      </section>
    </div>
  )
}
