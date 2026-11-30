// The sound director: turns the game's authoritative events (the film handing over, a door, the
// night, the red line, the escape) into the town's soundscape. Every timing here hangs off a
// story event or the car's position, never a free-running timer.

import { voice } from './voice.ts'
import { audio, type Loop } from './engine.ts'
import { engineMix, engineState } from './rpm.ts'
import type { SurfaceKind } from '../world/town.ts'

const W = (name: string): string => `/audio/world/${name}.mp3`

type Vec = { x: number; y: number; z: number }

/** A sound placed in the town: it only plays while the car is near enough to hear it. */
interface Emitter {
  readonly name: string
  readonly at: Vec
  readonly level: number
  /** Metres beyond which it is silent (and its loop is let go). */
  readonly reach: number
  readonly near?: number
  /** Muffled through glass or a wall. */
  readonly filter?: number
  /** Day, night, or both. */
  readonly when: 'day' | 'night' | 'always'
  loop?: Loop
}

/** First-time moments that play once per visit: a fragment of the motif, a bell. */
interface Cue {
  readonly at: Vec
  readonly radius: number
  readonly when: 'day' | 'night'
  readonly play: () => void
  done?: boolean
}

export interface TownSounds {
  readonly emitters: readonly Omit<Emitter, 'loop'>[]
  readonly diner: Vec
  readonly church: Vec
  readonly trailers: Vec
  readonly payphone: Vec
}

/** How long after a back-door visitor arrives before the payphone starts ringing. */
const RING_AFTER = 75_000
const RING_REACH = 60

class Soundscape {
  private beds: Partial<Record<'wind' | 'cicadas' | 'crickets' | 'drone' | 'carrier' | 'pulse' | 'room', Loop>> = {}
  private engine: { idle: Loop; motor: Loop; hiss: Loop; gravel: Loop } | null = null
  private emitters: Emitter[] = []
  private cues: Cue[] = []
  private town: TownSounds | null = null
  private night = false
  private inLot = false
  /** Came in the back way: the town is already dark, with no cicadas at all. */
  private dark = false
  private started = false
  private escaped = false
  private surface: SurfaceKind = 'road'
  /** After nightfall the whole town holds its breath for a few seconds before the night begins. */
  private hushUntil = 0
  private ringFrom = 0
  /** Lets the page keep a lasting, silent cue while the phone rings. */
  onRing: (() => void) | null = null
  private ring: Loop | null = null
  private phone: 'waiting' | 'ringing' | 'answered' = 'waiting'

  /** TUNE IN: the radio switch, then the needle hunting through static. */
  tuneIn(): void {
    void audio.play(W('knob'), 'effects', 0.7)
    window.setTimeout(() => void audio.play(W('tuning'), 'effects', 0.45), 120)
  }

  /** The title card over the live town: the jingle, still incomplete. */
  jingle(): void {
    void audio.play(W('jingle'), 'music', 0.8)
  }

  /**
   * The film hands over to the town. The air fades in under the title, the Cadillac's engine
   * catches, and the town's sources wake. `lost` visitors arrive somewhere with no town at all.
   */
  enterTown(town: TownSounds, lost: boolean): void {
    if (this.started) return
    this.started = true
    this.town = town
    this.beds.wind = audio.loop(W('wind'), { bus: 'ambience', level: 0 })
    this.beds.cicadas = audio.loop(W('cicadas'), { bus: 'ambience', level: 0 })
    this.engine = {
      idle: audio.loop(W('idle'), { bus: 'effects', level: 0, filter: 1800 }),
      motor: audio.loop(W('motor'), { bus: 'effects', level: 0, filter: 1800 }),
      hiss: audio.loop(W('hiss'), { bus: 'effects', level: 0 }),
      gravel: audio.loop(W('gravel'), { bus: 'effects', level: 0 }),
    }
    this.emitters = town.emitters.map((e) => ({ ...e }))
    this.cues = [
      // The first time the car pulls up somewhere, the motif drifts past from nowhere in particular.
      { at: town.diner, radius: 22, when: 'day', play: () => this.fragment() },
      { at: town.church, radius: 18, when: 'day', play: () => this.bell(town.church) },
      { at: town.trailers, radius: 26, when: 'night', play: () => void audio.play(W('dogs'), 'ambience', 0.35, { position: { ...town.trailers, x: town.trailers.x + 30 }, near: 20 }) },
    ]
    this.dark = lost
    if (lost) this.ringFrom = performance.now() + RING_AFTER
    this.setLot(lost)
  }

  /** The forbidden lot where missing pages end up: no insects, no town, only a carrier tone. */
  setLot(inLot: boolean): void {
    this.inLot = inLot
    if (inLot) {
      this.beds.carrier ??= audio.loop(W('carrier'), { bus: 'ambience', level: 0, filter: 2500 })
      this.beds.carrier.fade(0.32, 3)
      this.beds.wind?.fade(0.12, 3)
      this.beds.cicadas?.fade(0, 2)
    } else {
      this.beds.carrier?.fade(0, 4)
      if (this.dark && !this.night) {
        this.beds.wind?.fade(0.16, 5)
        this.beds.crickets ??= audio.loop(W('crickets'), { bus: 'ambience', level: 0 })
        this.beds.crickets.fade(0.3, 6)
        this.beds.drone ??= audio.loop(W('drone-night'), { bus: 'music', level: 0 })
        this.beds.drone.fade(0.2, 10)
      } else if (!this.night) {
        this.beds.wind?.fade(0.45, 5)
        this.beds.cicadas?.fade(0.55, 6)
      }
    }
  }

  /**
   * Nightfall: the signature moment. The cicadas stop at once. Then nearly nothing. Then a bell
   * nobody rang, and only after that the night: crickets, a drone, and the motif gone wrong.
   */
  nightfall(): void {
    if (this.night) return
    this.night = true
    this.beds.cicadas?.fade(0, 0.06)
    this.beds.wind?.fade(0.03, 1)
    // Not only the insects: the diner, the radios, the neon, everything stops with them.
    // Long enough for June and the announcer to speak into the silence before the night begins.
    this.hushUntil = performance.now() + 13000
    for (const e of this.emitters) e.loop?.fade(0, 0.08)
    voice.caption('[The cicadas stop.]', 3000)
    window.setTimeout(() => {
      // Into the silence, so it must be heard wherever the car is: not placed far off in the town.
      void audio.play(W('bell'), 'effects', 1)
      voice.caption('[A bell rings once, somewhere in town.]', 3500)
    }, 4200)
    window.setTimeout(() => {
      // ??=: a back-door visitor already has the night's beds running.
      this.beds.crickets ??= audio.loop(W('crickets'), { bus: 'ambience', level: 0 })
      this.beds.crickets.fade(0.3, 10)
      this.beds.wind?.fade(0.16, 12)
      this.beds.drone ??= audio.loop(W('drone-night'), { bus: 'music', level: 0 })
      this.beds.drone.fade(0.32, 16)
      this.beds.pulse ??= audio.loop(W('pulse'), { bus: 'music', level: 0 })
    }, 13000)
    window.setTimeout(() => void audio.play(W('motif-night'), 'music', 0.55), 26000)
  }

  /** Night already fallen (a resumed run): the night's beds, without the ceremony. */
  nightNow(): void {
    if (this.night) return
    this.night = true
    this.beds.cicadas?.fade(0, 1)
    this.beds.crickets ??= audio.loop(W('crickets'), { bus: 'ambience', level: 0 })
    this.beds.crickets.fade(0.3, 3)
    this.beds.wind?.fade(0.16, 3)
    this.beds.drone ??= audio.loop(W('drone-night'), { bus: 'music', level: 0 })
    this.beds.drone.fade(0.32, 4)
    this.beds.pulse ??= audio.loop(W('pulse'), { bus: 'music', level: 0 })
  }

  /** Total silence: every bus but the voice drops away for a moment, then comes back as it was. */
  silence(ms: number): void {
    const buses = ['ambience', 'music', 'effects'] as const
    for (const bus of buses) audio.setBus(bus, 0, 0.15)
    window.setTimeout(() => {
      audio.setBus('ambience', 0.8, 2.5)
      audio.setBus('music', 0.7, 2.5)
      audio.setBus('effects', 1, 1.5)
    }, ms)
  }

  /** The way out: everything that frightened falls away, and the motif finally resolves. */
  escape(): void {
    if (this.escaped) return
    this.escaped = true
    this.ring?.fade(0, 0.5)
    for (const bed of Object.values(this.beds)) bed?.fade(0, 2.5)
    for (const e of this.emitters) e.loop?.fade(0, 2)
    if (this.engine) for (const layer of Object.values(this.engine)) layer.fade(0, 3)
    audio.setBus('ambience', 0, 3)
    void audio.play(W('motif-escape'), 'music', 0.9)
  }

  /** Going inside: the town is muffled behind the door, and a room's own hush takes over. */
  enter(place: string): void {
    audio.muffle(true)
    // Each room closes the town off; Room 404 almost entirely.
    const quiet = place === 'room404'
    audio.setBus('ambience', quiet ? 0.12 : 0.45, 1.2)
    audio.setBus('music', quiet ? 0.2 : 0.55, 1.2)
    if (place === 'payphone') this.answer()
    if (place !== 'room404' && place !== 'drivein' && place !== 'payphone') void audio.play(W('chime'), 'effects', 0.5)
    this.beds.room ??= audio.loop(W('roomtone'), { bus: 'effects', level: 0 })
    // Room 404 is the closest and driest the game ever gets.
    this.beds.room.fade(place === 'room404' ? 0.5 : 0.25, 1.2)
  }

  leave(): void {
    audio.muffle(false)
    audio.setBus('ambience', 0.8, 1.5)
    audio.setBus('music', 0.7, 1.5)
    this.beds.room?.fade(0, 1)
  }

  /** The receiver comes off the hook: the ringing stops mid-ring. */
  private answer(): void {
    this.phone = 'answered'
    this.ring?.stop(0.04)
    this.ring = null
    void audio.play('/audio/sfx/hit-plastic.mp3', 'effects', 0.5, { rate: 0.7 })
  }

  /** The line goes dead: a soft click at the other end, then the dial tone. */
  hangUp(): void {
    void audio.play(W('hangup'), 'voice', 0.35)
  }

  crow(at: Vec): void {
    void audio.play(W(Math.random() > 0.5 ? 'crow1' : 'crow2'), 'ambience', 0.5, { position: at, near: 8, rate: 0.9 + Math.random() * 0.2 })
  }

  bump(strength: number): void {
    void audio.play('/audio/sfx/hit-wall.mp3', 'effects', 0.12 + strength * 0.2, { rate: 0.8 })
  }

  /** Called every frame with the car's state. */
  update(car: { x: number; z: number; speed: number; throttle: number; surface: SurfaceKind }, forward: { x: number; z: number }): void {
    if (!this.started) return
    // The ring is captioned on the same schedule whether or not the sound is on.
    this.payphone(car)
    if (!audio.unlocked) return
    audio.listen(car.x, car.z, forward.x, forward.z)
    this.drive(car)
    this.place(car)
  }

  /** After dark the payphone by the gas station rings for the visitor, and keeps ringing until answered. */
  private payphone(car: { x: number; z: number }): void {
    const town = this.town
    if (!town || this.phone === 'answered') return
    const d = Math.hypot(car.x - town.payphone.x, car.z - town.payphone.z)
    const due = this.ringFrom > 0 && performance.now() > this.ringFrom && !this.inLot && !this.escaped
    if (due && this.phone === 'waiting' && d < RING_REACH) {
      voice.caption('[A payphone is ringing by the gas station.]', 4500)
      this.phone = 'ringing'
      this.onRing?.()
    }
    if (due && d < RING_REACH && !this.ring && audio.unlocked) {
      this.ring = audio.loop(W('ring'), { bus: 'ambience', level: 0, position: { ...town.payphone, y: 1.5 }, near: 5 })
    }
    if (this.ring) {
      const edge = Math.min(1, Math.max(0, (RING_REACH - d) / (RING_REACH * 0.3)))
      this.ring.fade(due ? 0.7 * edge : 0, 0.4)
    }
  }

  private drive(car: { speed: number; throttle: number; surface: SurfaceKind }): void {
    const e = this.engine
    if (!e || this.escaped) return
    const { rpm, load } = engineState(car.speed, car.throttle)
    const mix = engineMix(rpm)
    // Pitch follows the revs; the filter opens when the throttle is pressed and closes on the coast.
    e.idle.rate(0.85 + rpm * 0.55)
    e.motor.rate(0.62 + rpm * 0.7)
    // Quiet enough at idle that the town carries the day, and that the night's silence lands.
    e.idle.fade(0.22 * mix.idle, 0.12)
    e.motor.fade(0.42 * mix.motor * (0.75 + load * 0.25), 0.12)
    const open = 700 + load * 2600 + rpm * 1600
    e.idle.filter(open)
    e.motor.filter(open)
    // Tyres: hiss on paving, crunch on gravel, a duller rumble on dirt, crossfaded as the wheels move.
    const v = Math.min(1, Math.abs(car.speed) / 16)
    const loose = car.surface === 'gravel' || car.surface === 'dirt'
    e.hiss.fade(loose ? 0 : 0.22 * v ** 1.4, 0.25)
    e.gravel.fade(loose ? 0.6 * Math.min(1, v * 1.6) : 0, 0.25)
    e.gravel.rate(0.75 + v * 0.5)
    e.gravel.filter(car.surface === 'dirt' ? 900 : 6000)
    if (car.surface !== this.surface && (car.surface === 'sidewalk' || this.surface === 'sidewalk') && Math.abs(car.speed) > 1.5) this.bump(v)
    this.surface = car.surface
  }

  private place(car: { x: number; z: number }): void {
    for (const e of this.emitters) {
      const d = Math.hypot(car.x - e.at.x, car.z - e.at.z)
      const time = e.when === 'always' || (e.when === 'night') === (this.night || this.dark)
      const audible = time && !this.inLot && !this.escaped && d < e.reach && performance.now() > this.hushUntil
      if (audible && !e.loop) e.loop = audio.loop(W(e.name), { bus: 'ambience', level: 0, position: e.at, near: e.near ?? 6, filter: e.filter })
      if (e.loop) {
        // Fade in from the edge of its reach, so a source never switches on audibly.
        const edge = Math.min(1, Math.max(0, (e.reach - d) / (e.reach * 0.35)))
        e.loop.fade(audible ? e.level * edge : 0, 0.6)
      }
    }
    for (const cue of this.cues) {
      if (cue.done || (cue.when === 'night') !== (this.night || this.dark) || this.inLot) continue
      if (Math.hypot(car.x - cue.at.x, car.z - cue.at.z) < cue.radius) {
        cue.done = true
        cue.play()
      }
    }
  }

  private fragment(): void {
    void audio.play(W('motif-day'), 'music', 0.4)
  }

  private bell(at: Vec): void {
    void audio.play(W('bell'), 'ambience', 0.8, { position: { ...at, y: 12 }, near: 30 })
  }
}

export const soundscape = new Soundscape()
