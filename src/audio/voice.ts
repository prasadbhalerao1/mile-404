// Spoken lines: one voice at a time, always captioned, audible only after the visitor opts in.

import { LINE_TEXT, type LineId } from '../lore/lines.ts'

type CaptionListener = (caption: string | null) => void

class VoicePlayer {
  private audio: HTMLAudioElement | null = null
  private enabled = false
  private listeners = new Set<CaptionListener>()
  private clearTimer = 0

  get soundOn(): boolean {
    return this.enabled
  }

  setSound(on: boolean): void {
    this.enabled = on
    if (this.audio) this.audio.muted = !on
  }

  onCaption(listener: CaptionListener): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Play a line. Resolves when it finishes (or after its reading time when muted). */
  play(id: LineId): Promise<void> {
    this.stop()
    const caption = LINE_TEXT[id]
    this.emit(caption)
    const readingTime = Math.max(2200, caption.length * 65)

    return new Promise((resolve) => {
      const done = (): void => {
        window.clearTimeout(this.clearTimer)
        this.clearTimer = window.setTimeout(() => this.emit(null), 600)
        resolve()
      }
      const audio = new Audio(`/audio/voice/${id}.mp3`)
      audio.muted = !this.enabled
      this.audio = audio
      audio.addEventListener('ended', done, { once: true })
      audio.play().catch(() => window.setTimeout(done, readingTime))
    })
  }

  /** A one-shot sound effect from /audio/sfx, respecting the visitor's sound choice. */
  playEffect(name: string, volume = 0.8): void {
    if (!this.enabled) return
    const effect = new Audio(`/audio/sfx/${name}.mp3`)
    effect.volume = Math.min(1, Math.max(0, volume))
    void effect.play().catch(() => undefined)
  }

  stop(): void {
    if (this.audio) {
      this.audio.pause()
      this.audio = null
    }
  }

  private emit(caption: string | null): void {
    for (const listener of this.listeners) listener(caption)
  }
}

export const voice = new VoicePlayer()
