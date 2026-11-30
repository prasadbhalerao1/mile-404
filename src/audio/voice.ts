// Spoken lines: one voice at a time, always captioned, audible only after the visitor opts in.

import { LINE_TEXT, type LineId } from '../lore/lines.ts'
import { audio } from './engine.ts'

type CaptionListener = (caption: string | null) => void

/** How long a line may wait behind another before it has missed its moment. */
const MAX_WAIT_MS = 9000

class VoicePlayer {
  private audio: HTMLAudioElement | null = null
  private enabled = false
  private listeners = new Set<CaptionListener>()
  private clearTimer = 0
  private ducking = false
  /** Resolves the line in progress: a line that is stopped still counts as over. */
  private finish: (() => void) | null = null
  /** Lines waiting their turn, and a counter that stop() bumps to drop them all. */
  private queue: Promise<void> = Promise.resolve()
  private generation = 0

  get soundOn(): boolean {
    return this.enabled
  }

  setSound(on: boolean): void {
    this.enabled = on
    audio.setMuted(!on)
    if (this.audio) this.audio.muted = !on
  }

  /** A caption for a sound rather than a line: "[The cicadas stop.]" */
  caption(text: string, ms = 3500): void {
    this.emit(text)
    window.clearTimeout(this.clearTimer)
    this.clearTimer = window.setTimeout(() => this.emit(null), ms)
  }

  onCaption(listener: CaptionListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /**
   * Play a line. Resolves when it finishes (or after its reading time when muted).
   * `phone` plays the copy filtered down a 1961 telephone line.
   */
  play(id: LineId, options: { phone?: boolean } = {}): Promise<void> {
    // One voice at a time, and nobody is cut off mid-sentence: a new line waits for the one being
    // spoken. A line that has waited too long has missed its moment and is dropped.
    const generation = this.generation
    const asked = performance.now()
    const turn = this.queue.then(() =>
      generation !== this.generation || performance.now() - asked > MAX_WAIT_MS ? undefined : this.speak(id, options),
    )
    this.queue = turn.catch(() => undefined)
    return turn
  }

  private speak(id: LineId, { phone = false }: { phone?: boolean }): Promise<void> {
    const caption = LINE_TEXT[id]
    // A sound caption still counting down must not wipe the line off the screen.
    window.clearTimeout(this.clearTimer)
    this.emit(caption)
    const readingTime = Math.max(2200, caption.length * 65)

    return new Promise((resolve) => {
      const done = (): void => {
        if (this.finish !== done) return
        this.finish = null
        this.release()
        window.clearTimeout(this.clearTimer)
        this.clearTimer = window.setTimeout(() => this.emit(null), 600)
        resolve()
      }
      this.finish = done
      const element = new Audio(phone ? `/audio/world/phone-${id}.mp3` : `/audio/voice/${id}.mp3`)
      element.muted = !this.enabled
      this.audio = element
      // Through the voice bus, so the music and the town step back while someone speaks.
      audio.attach(element, 'voice')
      if (this.enabled && !this.ducking) {
        this.ducking = true
        audio.duck(true)
      }
      element.addEventListener('ended', done, { once: true })
      element.play().catch(() => window.setTimeout(done, readingTime))
    })
  }

  /**
   * A line from the story's script: the recording when there is one, otherwise the caption alone,
   * held for its reading time. Resolves when it is over either way.
   */
  say(line: { id?: LineId; who: string; text: string }): Promise<void> {
    if (line.id) return this.play(line.id)
    const ms = Math.max(2400, line.text.length * 70)
    this.caption(`${line.who}: ${line.text}`, ms)
    return new Promise((resolve) => window.setTimeout(resolve, ms))
  }

  /** A one-shot sound effect from /audio/sfx, respecting the visitor's sound choice. */
  playEffect(name: string, volume = 0.8): void {
    if (!this.enabled) return
    void audio.play(`/audio/sfx/${name}.mp3`, 'effects', Math.min(1, Math.max(0, volume)))
  }

  stop(): void {
    // Anything still waiting its turn is dropped too.
    this.generation++
    this.finish?.()
    if (this.audio) {
      this.audio.pause()
      this.audio = null
    }
    this.release()
  }

  private release(): void {
    if (!this.ducking) return
    this.ducking = false
    audio.duck(false)
  }

  private emit(caption: string | null): void {
    for (const listener of this.listeners) listener(caption)
  }
}

export const voice = new VoicePlayer()
