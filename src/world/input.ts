import type { CarInput } from './car.ts'

// Keyboard (arrows or WASD) plus a touch pad. Ignored while the visitor types in a form.

const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
} as const

export class DriveInput {
  private readonly held = new Set<string>()
  private touch: CarInput = { throttle: 0, steer: 0 }
  /** While a story moment is open the car stays parked. */
  private paused = false

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (this.paused) return
    if (event.ctrlKey || event.metaKey || event.altKey) return
    // Arrow keys belong to whatever form control has focus (the picture picker, a note).
    const target = event.target
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return
    if (target instanceof HTMLElement && target.isContentEditable) return
    if (Object.values(KEYS).some((codes) => (codes as readonly string[]).includes(event.code))) {
      event.preventDefault()
      this.held.add(event.code)
    }
  }

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code)
  }

  private readonly onBlur = (): void => {
    this.held.clear()
  }

  attach(): void {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.onBlur)
  }

  detach(): void {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('blur', this.onBlur)
    this.held.clear()
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    if (paused) this.held.clear()
  }

  setTouch(input: CarInput): void {
    this.touch = input
  }

  read(): CarInput {
    if (this.paused) return { throttle: 0, steer: 0 }
    const pressed = (codes: readonly string[]): number => (codes.some((code) => this.held.has(code)) ? 1 : 0)
    const throttle = pressed(KEYS.up) - pressed(KEYS.down) || this.touch.throttle
    const steer = pressed(KEYS.right) - pressed(KEYS.left) || this.touch.steer
    return { throttle, steer }
  }
}
