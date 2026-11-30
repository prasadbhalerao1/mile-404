// The audio engine: one long-lived AudioContext, created inside the TUNE IN gesture, routing every
// game sound through five buses into one protected master. Nothing here touches React.
//
//   voice ──┐
//   music ──┤ (ducked under voice)
//   ambience┤ (ducked under voice)
//   effects ┤
//   film ───┘ (never ducked; master volume and mute still apply)
//        └──> master gain ──> gentle limiter ──> speakers

export type Bus = 'voice' | 'music' | 'ambience' | 'effects' | 'film'

/** How far voice pushes the music and ambience down, in dB. Calibrated by ear. */
export const DUCK_DB = -8
const dbToGain = (db: number): number => 10 ** (db / 20)

export interface Loop {
  /** Glide to a new level (0..1) over `seconds`. */
  fade(level: number, seconds?: number): void
  rate(value: number, seconds?: number): void
  /** For positional sources: where the sound comes from. */
  at(x: number, y: number, z: number): void
  /** A filter on the loop (low-pass by default), for muffling through walls or opening the engine. */
  filter(frequency: number, seconds?: number): void
  stop(seconds?: number): void
}

export interface LoopOptions {
  readonly bus: Bus
  readonly level?: number
  /** Positional: a panner placed in the world, attenuated with distance. */
  readonly position?: { x: number; y: number; z: number }
  /** Distance at which the source is at full level (metres). */
  readonly near?: number
  readonly filter?: number
  readonly rate?: number
}

class AudioEngine {
  private ctx: AudioContext | null = null
  private master!: GainNode
  /** Between master and limiter: the vacuum before a scare pulls everything to absolute zero. */
  private hush!: GainNode
  private buses = new Map<Bus, GainNode>()
  private duckers = new Map<Bus, GainNode>()
  private walls = new Map<Bus, BiquadFilterNode>()
  private buffers = new Map<string, Promise<AudioBuffer | null>>()
  private volume = 0.85
  private muted = true
  private ducks = 0
  private listeners = new Set<() => void>()
  private analyser: AnalyserNode | null = null
  /** Loops currently sounding, for checking that nothing doubles up. */
  readonly live = new Set<Loop>()

  /** Create and resume the context. Must be called from inside a user gesture (the TUNE IN click). */
  unlock(): void {
    if (!this.ctx) {
      const ctx = new AudioContext({ latencyHint: 'interactive' })
      this.ctx = ctx
      // Peak protection only: a gentle, fast limiter that touches nothing but stray peaks.
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -3
      limiter.knee.value = 2
      limiter.ratio.value = 12
      limiter.attack.value = 0.003
      limiter.release.value = 0.25
      this.master = ctx.createGain()
      this.hush = ctx.createGain()
      this.master.connect(this.hush).connect(limiter).connect(ctx.destination)
      this.analyser = ctx.createAnalyser()
      this.analyser.fftSize = 2048
      limiter.connect(this.analyser)
      for (const bus of ['voice', 'music', 'ambience', 'effects', 'film'] as const) {
        const gain = ctx.createGain()
        const ducker = ctx.createGain()
        // A low-pass per bus, wide open until a door closes on the town (see muffle).
        const wall = ctx.createBiquadFilter()
        wall.type = 'lowpass'
        wall.frequency.value = 20000
        gain.connect(wall).connect(ducker).connect(this.master)
        this.walls.set(bus, wall)
        this.buses.set(bus, gain)
        this.duckers.set(bus, ducker)
      }
      this.buses.get('music')!.gain.value = 0.7
      this.buses.get('ambience')!.gain.value = 0.8
      // Suspend with the tab, resume when it returns, keeping the visitor's choice.
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) void ctx.suspend()
        else if (!this.muted) void ctx.resume()
      })
      this.applyLevel(0)
    }
    void this.ctx.resume()
  }

  /** Output level after the limiter: peak (0..1) and RMS in dBFS. For QA and tests. */
  meter(): { peak: number; rmsDb: number } | null {
    if (!this.analyser) return null
    const data = new Float32Array(this.analyser.fftSize)
    this.analyser.getFloatTimeDomainData(data)
    let peak = 0
    let sum = 0
    for (const v of data) {
      peak = Math.max(peak, Math.abs(v))
      sum += v * v
    }
    return { peak, rmsDb: 10 * Math.log10(sum / data.length + 1e-12) }
  }

  get unlocked(): boolean {
    return this.ctx !== null
  }

  get context(): AudioContext | null {
    return this.ctx
  }

  get isMuted(): boolean {
    return this.muted
  }

  get masterVolume(): number {
    return this.volume
  }

  /** Effective level for film audio, which plays outside the graph (Remotion's own tags). */
  get filmLevel(): number {
    return this.muted ? 0 : this.volume
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (!muted && this.ctx?.state === 'suspended' && !document.hidden) void this.ctx.resume()
    this.applyLevel(0.25)
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume))
    this.applyLevel(0.08)
  }

  private applyLevel(seconds: number): void {
    if (this.ctx) this.ramp(this.master.gain, this.muted ? 0 : this.volume, seconds)
    for (const listener of this.listeners) listener()
  }

  /** Bus level, for scene changes (the film handing over, a room's closed door). */
  setBus(bus: Bus, level: number, seconds = 1): void {
    const gain = this.buses.get(bus)
    if (gain) this.ramp(gain.gain, level, seconds)
  }

  /** The bus a procedural sound (src/audio/synth.ts) plays into. */
  input(bus: Bus): GainNode | null {
    return this.buses.get(bus) ?? null
  }

  /**
   * Weaponised silence: every bus to absolute zero in 120 ms, held, then back at once, so whatever
   * plays next lands out of a vacuum.
   */
  vacuum(holdSeconds: number): void {
    const ctx = this.ctx
    if (!ctx) return
    const g = this.hush.gain
    const t = ctx.currentTime
    g.cancelScheduledValues(t)
    g.setValueAtTime(g.value, t)
    g.linearRampToValueAtTime(0, t + 0.12)
    g.setValueAtTime(0, t + holdSeconds)
    g.linearRampToValueAtTime(1, t + holdSeconds + 0.04)
  }

  /** Inside a building: the town outside goes dull behind the walls. */
  muffle(inside: boolean): void {
    if (!this.ctx) return
    for (const bus of ['ambience', 'music'] as const) {
      this.walls.get(bus)?.frequency.setTargetAtTime(inside ? 520 : 20000, this.ctx.currentTime, inside ? 0.15 : 0.4)
    }
  }

  /** Voice priority: music and ambience step back while anyone speaks, and return after. */
  duck(on: boolean): void {
    this.ducks = Math.max(0, this.ducks + (on ? 1 : -1))
    const level = this.ducks > 0 ? dbToGain(DUCK_DB) : 1
    for (const bus of ['music', 'ambience'] as const) {
      const ducker = this.duckers.get(bus)
      if (ducker) this.ramp(ducker.gain, level, this.ducks > 0 ? 0.25 : 0.9)
    }
  }

  /** The listener rides with the car and faces the way the camera looks, so screen-left is left. */
  listen(x: number, z: number, forwardX: number, forwardZ: number): void {
    const l = this.ctx?.listener
    if (!l || !this.ctx) return
    const t = this.ctx.currentTime
    if (l.positionX) {
      l.positionX.setTargetAtTime(x, t, 0.05)
      l.positionY.setTargetAtTime(1.6, t, 0.05)
      l.positionZ.setTargetAtTime(z, t, 0.05)
      l.forwardX.setTargetAtTime(forwardX, t, 0.05)
      l.forwardY.setTargetAtTime(0, t, 0.05)
      l.forwardZ.setTargetAtTime(forwardZ, t, 0.05)
    } else {
      l.setPosition(x, 1.6, z)
      l.setOrientation(forwardX, 0, forwardZ, 0, 1, 0)
    }
  }

  /** Route a media element (a spoken line) into a bus. */
  attach(element: HTMLAudioElement, bus: Bus): void {
    const ctx = this.ctx
    if (!ctx) return
    ctx.createMediaElementSource(element).connect(this.buses.get(bus)!)
  }

  load(url: string): Promise<AudioBuffer | null> {
    let pending = this.buffers.get(url)
    if (!pending) {
      const ctx = this.ctx
      pending = ctx
        ? fetch(url)
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status} ${url}`))))
            .then((data) => ctx.decodeAudioData(data))
            .catch(() => null)
        : Promise.resolve(null)
      if (ctx) this.buffers.set(url, pending)
    }
    return pending
  }

  /** A looping source. Starts silent and fades in, so nothing ever clicks on. */
  loop(url: string, options: LoopOptions): Loop {
    const ctx = this.ctx
    const handle = new LoopHandle(ctx, options, this.live)
    if (ctx) {
      void this.load(url).then((buffer) => {
        if (buffer) handle.start(buffer, this.buses.get(options.bus)!)
      })
    }
    return handle
  }

  /** A one-shot. Returns its duration (0 if it could not play). */
  async play(url: string, bus: Bus, level = 1, options: { position?: { x: number; y: number; z: number }; rate?: number; near?: number } = {}): Promise<number> {
    const ctx = this.ctx
    if (!ctx || this.muted) return 0
    const buffer = await this.load(url)
    if (!buffer) return 0
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = options.rate ?? 1
    const gain = ctx.createGain()
    gain.gain.value = level
    let node: AudioNode = source.connect(gain)
    if (options.position) node = node.connect(panner(ctx, options.position, options.near ?? 6))
    node.connect(this.buses.get(bus)!)
    source.start()
    return buffer.duration / (options.rate ?? 1)
  }

  private ramp(param: AudioParam, value: number, seconds: number): void {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    param.cancelScheduledValues(t)
    param.setValueAtTime(param.value, t)
    if (seconds <= 0) param.setValueAtTime(value, t)
    else param.linearRampToValueAtTime(value, t + seconds)
  }
}

function panner(ctx: AudioContext, p: { x: number; y: number; z: number }, near: number): PannerNode {
  // Equal-power panning keeps sources mono-compatible on phone speakers; inverse distance falls
  // off like the real thing without making far sources vanish too early.
  return new PannerNode(ctx, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: near, rolloffFactor: 1.1, maxDistance: 200, positionX: p.x, positionY: p.y, positionZ: p.z })
}

class LoopHandle implements Loop {
  private source: AudioBufferSourceNode | null = null
  private gain: GainNode | null = null
  private lowpass: BiquadFilterNode | null = null
  private pan: PannerNode | null = null
  private wanted: number
  private wantedRate: number
  private stopped = false

  private readonly ctx: AudioContext | null
  private readonly options: LoopOptions

  private readonly live: Set<Loop>

  constructor(ctx: AudioContext | null, options: LoopOptions, live: Set<Loop>) {
    this.ctx = ctx
    this.options = options
    this.live = live
    this.wanted = options.level ?? 1
    this.wantedRate = options.rate ?? 1
  }

  start(buffer: AudioBuffer, bus: AudioNode): void {
    const ctx = this.ctx
    if (!ctx || this.stopped) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.playbackRate.value = this.wantedRate
    const lowpass = ctx.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.value = this.options.filter ?? 20000
    const gain = ctx.createGain()
    gain.gain.value = 0
    let node: AudioNode = source.connect(lowpass).connect(gain)
    if (this.options.position) {
      this.pan = panner(ctx, this.options.position, this.options.near ?? 6)
      node = node.connect(this.pan)
    }
    node.connect(bus)
    // Start each loop at a random point, so two copies of a bed never phase against each other.
    source.start(0, Math.random() * buffer.duration)
    Object.assign(this, { source, gain, lowpass })
    this.live.add(this)
    this.fade(this.wanted, 1.5)
  }

  fade(level: number, seconds = 1): void {
    this.wanted = level
    if (!this.gain || !this.ctx) return
    const t = this.ctx.currentTime
    this.gain.gain.cancelScheduledValues(t)
    this.gain.gain.setValueAtTime(this.gain.gain.value, t)
    this.gain.gain.linearRampToValueAtTime(level, t + Math.max(0.02, seconds))
  }

  rate(value: number, seconds = 0.1): void {
    this.wantedRate = value
    if (this.source && this.ctx) this.source.playbackRate.setTargetAtTime(value, this.ctx.currentTime, seconds / 3)
  }

  filter(frequency: number, seconds = 0.2): void {
    if (this.lowpass && this.ctx) this.lowpass.frequency.setTargetAtTime(frequency, this.ctx.currentTime, seconds / 3)
  }

  at(x: number, y: number, z: number): void {
    if (!this.pan || !this.ctx) return
    const t = this.ctx.currentTime
    this.pan.positionX.setTargetAtTime(x, t, 0.05)
    this.pan.positionY.setTargetAtTime(y, t, 0.05)
    this.pan.positionZ.setTargetAtTime(z, t, 0.05)
  }

  stop(seconds = 1): void {
    this.stopped = true
    this.live.delete(this)
    this.fade(0, seconds)
    const source = this.source
    if (source && this.ctx) source.stop(this.ctx.currentTime + seconds + 0.05)
  }
}

export const audio = new AudioEngine()

// Development only: the live engine, for checking levels by hand.
if (import.meta.env.DEV) Object.assign(window, { hollowAudio: audio })
