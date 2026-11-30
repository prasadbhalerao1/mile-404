import { audio, type Bus } from './engine.ts'

// Sounds made in code, not recorded: the calibration sweep, the 17:17 clock, the starter motor, a
// fingernail on glass, the projector splice, the riser, and the jingle's missing fourth note.
// Each is a handful of Web Audio nodes built on demand and left to the garbage collector.

let noiseBuffer: AudioBuffer | null = null

function noise(ctx: AudioContext): AudioBufferSourceNode {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  const source = ctx.createBufferSource()
  source.buffer = noiseBuffer
  source.loop = true
  return source
}

function ready(bus: Bus): { ctx: AudioContext; out: AudioNode } | null {
  const ctx = audio.context
  const out = audio.input(bus)
  if (!ctx || !out || audio.isMuted) return null
  return { ctx, out }
}

/** Gain with an attack/decay envelope starting now. */
function envelope(ctx: AudioContext, peak: number, attack: number, decay: number): GainNode {
  const g = ctx.createGain()
  const t = ctx.currentTime
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(peak, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  return g
}

/**
 * Tuning WHM 40.4: band-passed static sweeps from the left ear to the right while highway wind
 * passes the other way, so the visitor hears space outside the screen before anything is shown.
 */
function calibrate(seconds = 2.5): void {
  const r = ready('effects')
  if (!r) return
  const { ctx, out } = r
  const t = ctx.currentTime
  const end = t + seconds
  const hiss = noise(ctx)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 6
  band.frequency.setValueAtTime(500, t)
  band.frequency.exponentialRampToValueAtTime(2400, end - 0.4)
  band.frequency.exponentialRampToValueAtTime(1100, end)
  const pan = ctx.createStereoPanner()
  pan.pan.setValueAtTime(-1, t)
  pan.pan.linearRampToValueAtTime(1, end - 0.3)
  pan.pan.linearRampToValueAtTime(0, end)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.32, t + 0.15)
  g.gain.setValueAtTime(0.32, end - 0.35)
  // The lock: the static narrows and drops away at 40.4.
  g.gain.linearRampToValueAtTime(0, end)
  hiss.connect(band).connect(pan).connect(g).connect(out)
  hiss.start(t)
  hiss.stop(end + 0.05)

  const wind = noise(ctx)
  const low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 420
  const windPan = ctx.createStereoPanner()
  windPan.pan.setValueAtTime(0.9, t)
  windPan.pan.linearRampToValueAtTime(-0.9, end)
  const wg = ctx.createGain()
  wg.gain.setValueAtTime(0, t)
  wg.gain.linearRampToValueAtTime(0.22, t + seconds / 2)
  wg.gain.linearRampToValueAtTime(0, end + 0.4)
  wind.connect(low).connect(windPan).connect(wg).connect(out)
  wind.start(t)
  wind.stop(end + 0.5)
}

/** One tick of a 1961 clock: a 6 ms noise burst through a narrow band. */
function tick(level = 0.18, pan = 0): void {
  const r = ready('effects')
  if (!r) return
  const { ctx, out } = r
  const n = noise(ctx)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 2200
  band.Q.value = 9
  const p = ctx.createStereoPanner()
  p.pan.value = pan
  const g = envelope(ctx, level, 0.001, 0.05)
  n.connect(band).connect(p).connect(g).connect(out)
  n.start()
  n.stop(ctx.currentTime + 0.08)
}

/** A projector splice going through the gate: a dry click with a little body. */
function splice(level = 0.4): void {
  const r = ready('effects')
  if (!r) return
  const { ctx, out } = r
  const n = noise(ctx)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.frequency.value = 900
  band.Q.value = 1.5
  const g = envelope(ctx, level, 0.001, 0.07)
  n.connect(band).connect(g).connect(out)
  n.start()
  n.stop(ctx.currentTime + 0.1)
}

/** A fingernail on the driver's glass, hard to one side: the one sound after the vacuum. */
function tap(pan = -0.95, level = 0.5): void {
  const r = ready('effects')
  if (!r) return
  const { ctx, out } = r
  const n = noise(ctx)
  const ring = ctx.createBiquadFilter()
  ring.type = 'bandpass'
  ring.frequency.value = 3400
  ring.Q.value = 18
  const p = ctx.createStereoPanner()
  p.pan.value = pan
  const g = envelope(ctx, level, 0.0015, 0.09)
  n.connect(ring).connect(p).connect(g).connect(out)
  n.start()
  n.stop(ctx.currentTime + 0.12)
}

/** The starter motor turning over, then the engine catching. About 0.9 s. */
function crank(): void {
  const r = ready('effects')
  if (!r) return
  const { ctx, out } = r
  const t = ctx.currentTime
  const n = noise(ctx)
  const low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 700
  // The starter's labour: the noise pulses at 9 Hz.
  const pulse = ctx.createGain()
  pulse.gain.value = 0.5
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 9
  const depth = ctx.createGain()
  depth.gain.value = 0.5
  lfo.connect(depth).connect(pulse.gain)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(0.45, t + 0.05)
  g.gain.setValueAtTime(0.45, t + 0.65)
  g.gain.linearRampToValueAtTime(0, t + 0.75)
  n.connect(low).connect(pulse).connect(g).connect(out)
  n.start(t)
  lfo.start(t)
  n.stop(t + 0.8)
  lfo.stop(t + 0.8)
  // It catches: one low thump.
  const thump = ctx.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(70, t + 0.7)
  thump.frequency.exponentialRampToValueAtTime(42, t + 1)
  const tg = ctx.createGain()
  tg.gain.setValueAtTime(0, t + 0.7)
  tg.gain.linearRampToValueAtTime(0.6, t + 0.72)
  tg.gain.exponentialRampToValueAtTime(0.0001, t + 1.1)
  thump.connect(tg).connect(out)
  thump.start(t + 0.7)
  thump.stop(t + 1.15)
}

/** A rising tone that never arrives: three octaves gliding up, the top fading as the bottom grows. */
function riser(seconds = 3, level = 0.16): void {
  const r = ready('music')
  if (!r) return
  const { ctx, out } = r
  const t = ctx.currentTime
  for (let i = 0; i < 3; i++) {
    const o = ctx.createOscillator()
    o.type = 'sine'
    const base = 110 * 2 ** i
    o.frequency.setValueAtTime(base, t)
    o.frequency.exponentialRampToValueAtTime(base * 2, t + seconds)
    const g = ctx.createGain()
    const peak = level * (i === 1 ? 1 : 0.55)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + seconds * (i === 0 ? 0.9 : 0.6))
    g.gain.linearRampToValueAtTime(0, t + seconds)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + seconds + 0.05)
  }
}

/**
 * The jingle's fourth note, the one that never played in 1961: a sine with a detuned triangle,
 * sagging 30 cents as it rings, like a tape that has waited too long.
 */
function fourthNote(seconds = 2.4, level = 0.32): void {
  const r = ready('music')
  if (!r) return
  const { ctx, out } = r
  const t = ctx.currentTime
  const pitch = 261.63
  const g = ctx.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(level, t + 0.03)
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  const warm = ctx.createBiquadFilter()
  warm.type = 'lowpass'
  warm.frequency.value = 2400
  g.connect(warm).connect(out)
  for (const [type, detune, mix] of [['sine', 0, 1], ['triangle', 7, 0.35]] as const) {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = pitch
    o.detune.setValueAtTime(detune, t)
    o.detune.linearRampToValueAtTime(detune - 30, t + seconds)
    const m = ctx.createGain()
    m.gain.value = mix
    o.connect(m).connect(g)
    o.start(t)
    o.stop(t + seconds + 0.05)
  }
}

/**
 * The 17:17 clock under the ruined town. It never keeps good time (each beat drifts a little), it
 * hurries as a townsperson gets near, and it stops dead while one is on screen.
 */
const heart = { on: false, timer: 0, frozen: false, near: Infinity }

function beat(): void {
  if (!heart.on) return
  if (!heart.frozen && !document.hidden) tick(0.12, Math.random() * 0.4 - 0.2)
  const hurry = heart.near < 25 ? 1 - 0.15 * (1 - heart.near / 25) : 1
  const drift = 1 + (Math.random() * 0.08 - 0.04)
  heart.timer = window.setTimeout(beat, 1000 * hurry * drift)
}

export const synth = {
  calibrate,
  tick,
  splice,
  tap,
  crank,
  riser,
  fourthNote,
  heartbeat(on: boolean): void {
    if (on === heart.on) return
    heart.on = on
    window.clearTimeout(heart.timer)
    if (on) heart.timer = window.setTimeout(beat, 1000)
  },
  /** Fed by the townspeople each frame: whether one is in view, and how near the nearest is. */
  gaze(locked: boolean, near: number): void {
    heart.frozen = locked
    heart.near = near
  },
}
