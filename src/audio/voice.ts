// Spoken lines: one voice at a time, always captioned, audible only after the visitor opts in.

import { LINE_TEXT, type LineId } from '../lore/lines.ts'
import { audio } from './engine.ts'

type CaptionListener = (caption: string | null) => void

class VoicePlayer {
  private audio: HTMLAudioElement | null = null
  private enabled = false
  private listeners = new Set<CaptionListener>()
  private clearTimer = 0
  private ducking = false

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
  play(id: LineId, { phone = false }: { phone?: boolean } = {}): Promise<void> {
    this.stop()
    const caption = LINE_TEXT[id]
    this.emit(caption)
    const readingTime = Math.max(2200, caption.length * 65)

    return new Promise((resolve) => {
      const done = (): void => {
        this.release()
        window.clearTimeout(this.clearTimer)
        this.clearTimer = window.setTimeout(() => this.emit(null), 600)
        resolve()
      }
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

  /** A one-shot sound effect from /audio/sfx, respecting the visitor's sound choice. */
  playEffect(name: string, volume = 0.8): void {
    if (!this.enabled) return
    void audio.play(`/audio/sfx/${name}.mp3`, 'effects', Math.min(1, Math.max(0, volume)))
  }

  stop(): void {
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
