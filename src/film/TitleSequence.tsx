import type { CSSProperties, ReactNode } from 'react'
import { filmAudio } from './filmAudio.ts'
import { SOUND_CAPTIONS } from '../lore/telegram.ts'
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, random, useCurrentFrame } from 'remotion'

// The homepage intro as a title sequence: archival, typographic, driven by sound.
// 30 fps · 1920×1080 · 30 s. Every beat below is in frames.
export const FPS = 30
export const DURATION = 900

const SFX = (name: string): string => filmAudio(`/audio/sfx/${name}.mp3`)
const VOICE = (id: string): string => filmAudio(`/audio/voice/${id}.mp3`)
const ease = Easing.bezier(0.22, 1, 0.36, 1)
const SLAB = '"Alfa Slab One", serif'
const MONO = '"Courier Prime", monospace'

/** Film grain, flicker and gate weave: what makes it feel projected, not rendered. */
function Projected({ children, strength = 1 }: { children: ReactNode; strength?: number }) {
  const frame = useCurrentFrame()
  const weaveX = (random(`x${frame}`) - 0.5) * 3 * strength
  const weaveY = (random(`y${frame}`) - 0.5) * 2 * strength
  const flicker = 1 - random(`f${frame}`) * 0.12 * strength
  return (
    <AbsoluteFill style={{ filter: `brightness(${flicker})`, transform: `translate(${weaveX}px, ${weaveY}px)` }}>
      {children}
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1.4px)',
          backgroundSize: '3px 3px',
          backgroundPosition: `${random(`g${frame}`) * 3}px ${random(`h${frame}`) * 3}px`,
          mixBlendMode: 'overlay',
          opacity: 0.9 * strength,
        }}
      />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.75) 100%)' }} />
      {random(`s${frame}`) > 0.92 && (
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: `${random(`l${frame}`) * 100}%`, width: 2, background: 'rgba(255,255,255,0.18)' }} />
      )}
    </AbsoluteFill>
  )
}

function Caption({ children }: { children: ReactNode }) {
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, display: 'flex', justifyContent: 'center' }}>
      <p style={{ margin: 0, maxWidth: 1300, padding: '10px 22px', background: 'rgba(0,0,0,0.72)', color: '#fff', font: '40px system-ui, sans-serif', lineHeight: 1.4, textAlign: 'center' }}>
        {children}
      </p>
    </div>
  )
}

/** 0–4 s: the projector starts, then the newsreel slate. */
function Slate() {
  const frame = useCurrentFrame()
  const light = interpolate(frame, [0, 6, 10, 18, 24, 40], [0, 0.9, 0.1, 0.7, 0.2, 1], { extrapolateRight: 'clamp' })
  const textIn = interpolate(frame, [30, 50], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const text: CSSProperties = { margin: 0, color: '#ece4d2', textAlign: 'center' }
  return (
    <Projected strength={1.3}>
      <AbsoluteFill style={{ background: `rgb(${30 * light}, ${28 * light}, ${25 * light})`, alignItems: 'center', justifyContent: 'center', filter: 'grayscale(1)' }}>
        <div style={{ opacity: textIn, border: '4px double #ece4d2', padding: '50px 90px' }}>
          <p style={{ ...text, font: `28px ${MONO}`, letterSpacing: '0.5em' }}>A NEWSREEL</p>
          <p style={{ ...text, font: `110px ${SLAB}`, lineHeight: 1.05, margin: '18px 0' }}>17 NOV 1961</p>
          <p style={{ ...text, font: `34px ${MONO}`, letterSpacing: '0.3em' }}>INTERSTATE 40 OPENS</p>
        </div>
      </AbsoluteFill>
    </Projected>
  )
}

const OLD_ROAD = 'M 120 620 C 300 520, 420 760, 600 640 S 880 470, 1000 600 S 1280 760, 1420 600 S 1700 500, 1820 590'
const TOWNS = [
  { name: 'BARSTOW', x: 190, y: 585 },
  { name: 'NEEDLES', x: 560, y: 655 },
  { name: 'HOLLOW MILE', x: 1000, y: 600, hero: true },
  { name: 'KINGMAN', x: 1400, y: 615 },
  { name: 'FLAGSTAFF', x: 1760, y: 570 },
]

/** 3.5–15.5 s: the interstate cuts straight past the towns, the old road fades, the stamp lands. */
function MapScene() {
  const frame = useCurrentFrame()
  const interstate = interpolate(frame, [15, 160], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease })
  const oldRoad = interpolate(frame, [215, 315], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const stampAt = 322
  const stamp = interpolate(frame, [stampAt, stampAt + 6], [2.6, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad) })
  const stampOpacity = frame >= stampAt ? 1 : 0
  const shake = frame >= stampAt && frame < stampAt + 8 ? (random(`k${frame}`) - 0.5) * 18 : 0
  const zoom = interpolate(frame, [0, 360], [1, 1.12])

  return (
    <Projected>
      <AbsoluteFill style={{ background: '#d9cfb8', filter: 'sepia(0.55) contrast(1.05)', transform: `translate(${shake}px, ${shake * 0.6}px) scale(${zoom})`, transformOrigin: '52% 55%' }}>
        <svg viewBox="0 0 1920 1080" width="100%" height="100%">
          <text x="120" y="160" style={{ font: `64px ${SLAB}`, fill: '#3b3024' }}>U.S. HIGHWAY SYSTEM · 1961</text>
          <text x="120" y="215" style={{ font: `26px ${MONO}`, fill: '#5a4a36', letterSpacing: 6 }}>ARIZONA · CALIFORNIA · OLD ROUTE 66</text>
          <path d={OLD_ROAD} fill="none" stroke="#7a5a3a" strokeWidth={9} strokeDasharray="22 14" opacity={oldRoad} />
          {TOWNS.map((town, index) => {
            const fade = town.hero ? 1 : interpolate(frame, [230 + index * 18, 260 + index * 18], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
            return (
              <g key={town.name} opacity={fade}>
                <circle cx={town.x} cy={town.y} r={town.hero ? 13 : 10} fill="#3b3024" />
                <text x={town.x} y={town.y - 28} textAnchor="middle" style={{ font: `${town.hero ? 30 : 24}px ${MONO}`, fill: '#3b3024', letterSpacing: 4 }}>
                  {town.name}
                </text>
              </g>
            )
          })}
          <line x1="80" y1="780" x2={80 + 1760 * interstate} y2="780" stroke="#2b2520" strokeWidth={22} />
          <line x1="80" y1="780" x2={80 + 1760 * interstate} y2="780" stroke="#d9cfb8" strokeWidth={3} strokeDasharray="40 30" />
          {interstate > 0.5 && (
            <g transform="translate(900 780)" opacity={interpolate(interstate, [0.5, 0.7], [0, 1], { extrapolateRight: 'clamp' })}>
              <path d="M -42 -52 L 42 -52 L 46 10 Q 0 56 -46 10 Z" fill="#2b2520" stroke="#d9cfb8" strokeWidth={5} />
              <text y="0" textAnchor="middle" style={{ font: `44px ${SLAB}`, fill: '#d9cfb8' }}>40</text>
            </g>
          )}
          <g transform={`translate(1000 690) rotate(-12) scale(${stamp})`} opacity={stampOpacity}>
            <rect x="-250" y="-70" width="500" height="140" fill="none" stroke="#a52d27" strokeWidth={10} />
            <text y="-6" textAnchor="middle" style={{ font: `58px ${SLAB}`, fill: '#a52d27' }}>MILE 404</text>
            <text y="48" textAnchor="middle" style={{ font: `34px ${MONO}`, fill: '#a52d27', letterSpacing: 14 }}>CLOSED</text>
          </g>
        </svg>
      </AbsoluteFill>
    </Projected>
  )
}

/** 19–28 s: the dial. The needle sweeps through static and stops on 40.4. */
function Dial() {
  const frame = useCurrentFrame()
  const sweep = interpolate(frame, [0, 70, 82, 90], [38.2, 40.9, 40.3, 40.4], { extrapolateRight: 'clamp', easing: ease })
  const glow = interpolate(frame, [82, 110], [0.2, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const position = ((sweep - 38) / 4) * 1400
  const fadeIn = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' })
  return (
    <Projected strength={0.6}>
      <AbsoluteFill style={{ background: '#0a0807', alignItems: 'center', justifyContent: 'center', opacity: fadeIn }}>
        <div style={{ position: 'relative', width: 1500, height: 300, borderRadius: 24, background: `radial-gradient(ellipse at ${(position / 1400) * 100}% 50%, rgba(255,170,80,${0.35 * glow}), rgba(255,140,60,0.06) 60%)`, boxShadow: 'inset 0 0 0 3px rgba(255,182,107,0.5)' }}>
          {Array.from({ length: 41 }, (_, i) => (
            <div key={i} style={{ position: 'absolute', left: 50 + i * 35, top: 70, width: 3, height: i % 5 === 0 ? 70 : 36, background: 'rgba(255,214,170,0.8)' }} />
          ))}
          {[38, 39, 40, 41, 42].map((mark, i) => (
            <div key={mark} style={{ position: 'absolute', left: 50 + i * 350 - 40, top: 170, width: 80, textAlign: 'center', font: `44px ${MONO}`, color: '#ffd9a8' }}>
              {mark}
            </div>
          ))}
          <div style={{ position: 'absolute', left: 50 + position, top: 30, width: 6, height: 240, marginLeft: -3, background: '#ff5a3c', boxShadow: `0 0 ${30 * glow}px #ff5a3c` }} />
        </div>
        <p style={{ position: 'absolute', top: 680, margin: 0, font: `40px ${MONO}`, letterSpacing: '0.4em', color: '#ffd9a8', opacity: glow }}>
          WHM · 40.4
        </p>
      </AbsoluteFill>
    </Projected>
  )
}

export function TitleSequence() {
  const frame = useCurrentFrame()
  // The last second dissolves to nothing, revealing the live town behind the film.
  const out = interpolate(frame, [DURATION - 40, DURATION], [1, 0], { extrapolateLeft: 'clamp' })
  return (
    <AbsoluteFill style={{ background: frame < DURATION - 40 ? '#000' : 'transparent', opacity: out }}>
      <Sequence durationInFrames={120}>
        <Slate />
      </Sequence>
      <Sequence from={105} durationInFrames={365}>
        <MapScene />
      </Sequence>
      <Sequence from={570} durationInFrames={330}>
        <Dial />
      </Sequence>

      <Sequence durationInFrames={470}>
        <Audio src={SFX('projector')} volume={0.55} />
      </Sequence>
      <Sequence from={105}>
        <Audio src={VOICE('R1')} />
      </Sequence>
      <Sequence from={310}>
        <Audio src={VOICE('R2')} />
      </Sequence>
      {/* 17:17: the tick, then from 17.6 s nothing at all until the static (dead air, 1.4 s). */}
      <Sequence from={300} durationInFrames={228}>
        <Audio src={SFX('drone')} volume={0.4} />
      </Sequence>
      <Sequence from={427}>
        <Audio src={SFX('stamp')} />
      </Sequence>
      <Sequence from={480} durationInFrames={48}>
        <Audio src={SFX('tick')} volume={0.7} />
      </Sequence>
      <Sequence from={570}>
        <Audio src={SFX('static')} volume={0.6} />
      </Sequence>
      <Sequence from={665}>
        <Audio src={VOICE('J1')} />
      </Sequence>

      <Sequence from={110} durationInFrames={195}>
        <Caption>Interstate Forty, opening today, will carry the motorist from Barstow to Oklahoma City… without a single stop!</Caption>
      </Sequence>
      <Sequence from={315} durationInFrames={140}>
        <Caption>And the old roads? Why, they'll simply… fade away.</Caption>
      </Sequence>
      <Sequence from={460} durationInFrames={100}>
        <Caption>{SOUND_CAPTIONS.applause}</Caption>
      </Sequence>
      <Sequence from={670} durationInFrames={190}>
        <Caption>WHM, forty point four. Road report… All roads open.</Caption>
      </Sequence>
    </AbsoluteFill>
  )
}
