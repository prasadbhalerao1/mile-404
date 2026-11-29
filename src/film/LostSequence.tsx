import { AbsoluteFill, Audio, Easing, Sequence, interpolate, random, useCurrentFrame } from 'remotion'

// The 404 intro: the visitor's own URL is typed, the road it names runs off the edge of the map,
// and the film admits what this place is. 30 fps · 1920×1080 · 14 s. Beats are in frames.
export const LOST_FPS = 30
export const LOST_DURATION = 420

export interface LostSequenceProps {
  /** The path the visitor typed, as displayed (already cleaned). */
  readonly path: string
  /** The same path as a road name, e.g. ASDFGH ROAD. */
  readonly road: string
}

const MONO = '"Courier Prime", monospace'
const SLAB = '"Alfa Slab One", serif'
const SFX = (name: string): string => `/audio/sfx/${name}.mp3`

/** 0–3.5 s: an address bar in the dark. The visitor's URL types itself, and the page fails to load. */
function AddressBar({ path }: { path: string }) {
  const frame = useCurrentFrame()
  const typed = Math.floor(interpolate(frame, [12, 12 + path.length * 2.2], [0, path.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }))
  const caret = Math.floor(frame / 8) % 2 === 0
  const failed = frame > 80
  return (
    <AbsoluteFill style={{ background: '#050505', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 1300, padding: '26px 34px', border: '2px solid rgba(241,233,214,0.25)', borderRadius: 14, font: `46px ${MONO}`, color: '#ece4d2', background: '#101010' }}>
        <span style={{ opacity: 0.45 }}>hollowmile</span>
        {path.slice(0, typed)}
        {!failed && caret && <span style={{ color: '#ff5a3c' }}>▌</span>}
      </div>
      <p style={{ marginTop: 40, font: `30px ${MONO}`, letterSpacing: '0.3em', color: '#ff5a3c', opacity: failed ? 1 : 0 }}>
        NO SUCH ROAD
      </p>
    </AbsoluteFill>
  )
}

/** 3.5–8.5 s: the road the visitor named, drawn off the edge of the 1961 map into nothing. */
function OffTheMap({ road }: { road: string }) {
  const frame = useCurrentFrame()
  const draw = interpolate(frame, [10, 110], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.22, 1, 0.36, 1) })
  const blank = interpolate(frame, [80, 140], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
  const weave = (random(`w${frame}`) - 0.5) * 3
  return (
    <AbsoluteFill style={{ background: '#d9cfb8', filter: 'sepia(0.55) contrast(1.05)', transform: `translateX(${weave}px)` }}>
      <svg viewBox="0 0 1920 1080" width="100%" height="100%">
        <path d="M 120 640 C 300 540, 420 760, 600 660 S 880 500, 1000 620" fill="none" stroke="#7a5a3a" strokeWidth={9} strokeDasharray="22 14" />
        <circle cx="1000" cy="620" r="13" fill="#3b3024" />
        <text x="1000" y="590" textAnchor="middle" style={{ font: `30px ${MONO}`, fill: '#3b3024', letterSpacing: 4 }}>HOLLOW MILE</text>
        {/* The visitor's road leaves the town and keeps going where the map has nothing. */}
        <path d="M 1000 620 C 1200 640, 1400 760, 1900 820" fill="none" stroke="#a52d27" strokeWidth={10} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - draw} />
        <text x="1060" y="700" textLength={road.length > 22 ? 420 : undefined} lengthAdjust="spacingAndGlyphs" style={{ font: `30px ${SLAB}`, fill: '#a52d27' }} opacity={draw}>{road}</text>
        <rect x="1500" y="0" width="420" height="1080" fill="#0a0908" opacity={blank * 0.92} />
        <text x="1710" y="560" textAnchor="middle" style={{ font: `30px ${MONO}`, fill: '#d9cfb8', letterSpacing: 8 }} opacity={blank}>
          NOT ON ANY MAP
        </text>
      </svg>
    </AbsoluteFill>
  )
}

/** 8.5–14 s: the confession, then a dissolve into the lot itself. */
function Confession() {
  const frame = useCurrentFrame()
  const typed = interpolate(frame, [0, 70], [0, 1], { extrapolateRight: 'clamp' })
  return (
    <AbsoluteFill style={{ background: '#050505', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ margin: 0, maxWidth: 1400, textAlign: 'center', font: `76px ${MONO}`, lineHeight: 1.3, letterSpacing: '0.06em', color: '#ff4a32', textShadow: '0 0 40px rgba(255,60,40,0.5)', clipPath: `inset(0 ${100 - typed * 100}% 0 0)` }}>
        YOU WERE NEVER SUPPOSED TO BE HERE.
      </p>
    </AbsoluteFill>
  )
}

function Caption({ children }: { children: string }) {
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 70, display: 'flex', justifyContent: 'center' }}>
      <p style={{ margin: 0, padding: '10px 22px', background: 'rgba(0,0,0,0.72)', color: '#fff', font: '40px system-ui, sans-serif' }}>{children}</p>
    </div>
  )
}

export function LostSequence({ path, road }: LostSequenceProps) {
  const frame = useCurrentFrame()
  const out = interpolate(frame, [LOST_DURATION - 30, LOST_DURATION], [1, 0], { extrapolateLeft: 'clamp' })
  return (
    <AbsoluteFill style={{ background: frame < LOST_DURATION - 30 ? '#000' : 'transparent', opacity: out }}>
      <Sequence durationInFrames={105}>
        <AddressBar path={path} />
      </Sequence>
      <Sequence from={105} durationInFrames={150}>
        <OffTheMap road={road} />
      </Sequence>
      <Sequence from={255}>
        <Confession />
      </Sequence>

      <Sequence from={78} durationInFrames={60}>
        <Audio src={SFX('static')} volume={0.7} />
      </Sequence>
      <Sequence from={105}>
        <Audio src={SFX('drone')} volume={0.45} />
      </Sequence>
      <Sequence from={255}>
        <Audio src={SFX('stamp')} volume={0.8} />
      </Sequence>
      <Sequence from={330}>
        <Audio src="/audio/voice/J3.mp3" />
      </Sequence>
      <Sequence from={332} durationInFrames={80}>
        <Caption>You're not supposed to be listening to this.</Caption>
      </Sequence>
    </AbsoluteFill>
  )
}
