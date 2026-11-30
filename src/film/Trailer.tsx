import '@fontsource/alfa-slab-one'
import '@fontsource/courier-prime'
import type { ReactNode } from 'react'
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, staticFile, useCurrentFrame } from 'remotion'

// The 60-second trailer: real frames from both worlds, cut to the game's own voices and score.
// Rendered with `npm run trailer` (frames and sound are copied into tools/trailer/public first).
// 30 fps · 1920×1080 · 60 s.
export const TRAILER_FPS = 30
export const TRAILER_FRAMES = 1800

const SLAB = '"Alfa Slab One", serif'
const MONO = '"Courier Prime", monospace'
const CREAM = '#f1e6d6'
const ease = Easing.bezier(0.22, 1, 0.36, 1)
const shot = (name: string): string => staticFile(`shots/${name}.jpg`)
const sound = (path: string): string => staticFile(`audio/${path}.mp3`)

/** A still, slowly pushed in: the camera never stops moving. */
function Still({ name, length, drift = 1 }: { name: string; length: number; drift?: number }) {
  const frame = useCurrentFrame()
  const t = frame / length
  const scale = interpolate(t, [0, 1], [1.04, 1.13])
  const x = interpolate(t, [0, 1], [0, -26 * drift])
  const fade = interpolate(frame, [0, 8, length - 8, length], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ opacity: fade, background: '#000' }}>
      <Img src={shot(name)} style={{ width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale}) translateX(${x}px)` }} />
    </AbsoluteFill>
  )
}

/** Grain, flicker and a vignette over everything: projected, not rendered. */
function Projected({ children }: { children: ReactNode }) {
  const frame = useCurrentFrame()
  const flicker = 1 - random(`f${frame}`) * 0.08
  return (
    <AbsoluteFill style={{ filter: `brightness(${flicker})`, background: '#000' }}>
      {children}
      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1.4px)',
          backgroundSize: '3px 3px',
          backgroundPosition: `${random(`g${frame}`) * 3}px ${random(`h${frame}`) * 3}px`,
          mixBlendMode: 'overlay',
        }}
      />
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.7) 100%)' }} />
    </AbsoluteFill>
  )
}

/** Type that arrives and leaves softly. */
function Words({ children, size = 64, font = SLAB, y = '50%', length, color = CREAM }: { children: ReactNode; size?: number; font?: string; y?: string; length: number; color?: string }) {
  const frame = useCurrentFrame()
  const opacity = interpolate(frame, [0, 14, length - 12, length], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease })
  const lift = interpolate(frame, [0, 20], [12, 0], { extrapolateRight: 'clamp', easing: ease })
  return (
    <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div
        style={{
          position: 'absolute',
          top: y,
          transform: `translateY(calc(-50% + ${lift}px))`,
          opacity,
          fontFamily: font,
          fontSize: size,
          color,
          letterSpacing: font === MONO ? '0.18em' : '0.04em',
          textAlign: 'center',
          textShadow: '0 2px 24px rgba(0,0,0,0.85)',
          padding: '0 80px',
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  )
}

interface Cut {
  readonly from: number
  readonly length: number
  readonly still: string
  readonly drift?: number
}

const CUTS: readonly Cut[] = [
  { from: 200, length: 165, still: 'h01-arrival' },
  { from: 360, length: 125, still: 'h02-main-street', drift: -1 },
  { from: 480, length: 115, still: 'h03-drive-in' },
  { from: 590, length: 115, still: 'h04-whm-night', drift: -1 },
  { from: 700, length: 105, still: 'h05-motel-vacancy' },
  { from: 800, length: 105, still: 'h06-crowd', drift: -1 },
  { from: 900, length: 105, still: 'h07-photograph' },
  { from: 1050, length: 125, still: 'l02-billboard' },
  { from: 1170, length: 95, still: 'l03-road-404', drift: -1 },
  { from: 1260, length: 145, still: 'l07-radio' },
  { from: 1400, length: 85, still: 'l04-ruined-street', drift: -1 },
  { from: 1480, length: 85, still: 'l05-graffiti-walls' },
  { from: 1560, length: 60, still: 'l06-blackout' },
]

/** [frame, sound, volume] */
const SOUNDS: readonly [number, string, number][] = [
  [0, 'world/telegraph', 0.35],
  [0, 'voice/R1', 1],
  [200, 'world/motif-day', 0.45],
  [210, 'voice/N1', 1],
  [370, 'voice/P1', 1],
  [480, 'world/drone-night', 0.4],
  [600, 'voice/A4', 1],
  [710, 'voice/N6', 1],
  [800, 'world/applause', 0.4],
  [805, 'voice/A5', 1],
  [945, 'voice/P5', 1],
  [1000, 'world/stinger', 0.7],
  [1050, 'world/carrier', 0.3],
  [1080, 'voice/P6', 1],
  [1265, 'voice/J1', 1],
  [1560, 'world/breath', 0.8],
  [1600, 'world/stinger', 0.6],
  [1680, 'voice/N2', 1],
  [1735, 'world/jingle-almost', 0.7],
]

export function Trailer() {
  return (
    <Projected>
      {/* Act one: the road that was switched off. */}
      <Sequence from={10} durationInFrames={70}>
        <Words font={MONO} size={44} length={70}>17 NOV 1961</Words>
      </Sequence>
      <Sequence from={70} durationInFrames={70}>
        <Words length={70}>INTERSTATE 40 OPENS</Words>
      </Sequence>
      <Sequence from={135} durationInFrames={65}>
        <Words length={65} size={56}>THE OLD ROAD IS SWITCHED OFF</Words>
      </Sequence>

      {CUTS.map((cut) => (
        <Sequence key={cut.still} from={cut.from} durationInFrames={cut.length}>
          <Still name={cut.still} length={cut.length} drift={cut.drift} />
        </Sequence>
      ))}

      {/* Act two: the town, still welcoming. */}
      <Sequence from={225} durationInFrames={130}>
        <Words y="80%" size={54} length={130}>HOLLOW MILE · POP. 1,214</Words>
      </Sequence>
      <Sequence from={490} durationInFrames={95}>
        <Words y="82%" font={MONO} size={34} length={95}>A TOWN THAT NEVER STOPPED WELCOMING</Words>
      </Sequence>
      <Sequence from={600} durationInFrames={95}>
        <Words y="82%" font={MONO} size={34} length={95}>STOP THE PROJECTOR · SILENCE THE STATION · KILL THE SIGN</Words>
      </Sequence>
      <Sequence from={905} durationInFrames={90}>
        <Words y="86%" font={MONO} size={30} length={90}>THE GUEST OF HONOUR</Words>
      </Sequence>

      {/* Act three: the road that doesn't exist. */}
      <Sequence from={1005} durationInFrames={45}>
        <Words size={50} length={45}>NOW TYPE A ROAD THAT DOESN'T EXIST</Words>
      </Sequence>
      <Sequence from={1265} durationInFrames={135}>
        <Words y="86%" font={MONO} size={30} length={135}>EVERY BROKEN URL IS A FREQUENCY · FIND THE LAST TRANSMISSION</Words>
      </Sequence>
      <Sequence from={1620} durationInFrames={180}>
        <AbsoluteFill style={{ background: '#000' }} />
        <Words size={150} y="40%" length={180}>MILE 404</Words>
      </Sequence>
      <Sequence from={1650} durationInFrames={150}>
        <Words font={MONO} size={34} y="56%" length={150}>YOU WEREN'T SUPPOSED TO BE HERE</Words>
      </Sequence>
      <Sequence from={1700} durationInFrames={100}>
        <Words font={MONO} size={30} y="72%" length={100} color="#ff5c61">mile-404.pages.dev · try any page that doesn't exist</Words>
      </Sequence>

      {SOUNDS.map(([from, path, volume], i) => (
        <Sequence key={i} from={from}>
          <Audio src={sound(path)} volume={volume} />
        </Sequence>
      ))}
    </Projected>
  )
}
