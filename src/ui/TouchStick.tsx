import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { DriveInput } from '../world/input.ts'
import './touch.css'

const RADIUS = 52

/** Phones and tablets: a thumb stick. Up drives, down brakes and reverses, sideways steers. */
export function TouchStick({ input }: { input: DriveInput }) {
  const [touch, setTouch] = useState(() => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const origin = useRef<{ x: number; y: number; id: number } | null>(null)

  // A laptop with a touchscreen gets the stick the first time it is touched.
  useEffect(() => {
    if (touch) return
    const show = (): void => setTouch(true)
    window.addEventListener('touchstart', show, { once: true, passive: true })
    return () => window.removeEventListener('touchstart', show)
  }, [touch])

  useEffect(() => () => input.setTouch({ throttle: 0, steer: 0 }), [input])

  if (!touch) return null

  const move = (event: PointerEvent<HTMLDivElement>): void => {
    const o = origin.current
    if (!o || o.id !== event.pointerId) return
    let dx = event.clientX - o.x
    let dy = event.clientY - o.y
    const length = Math.hypot(dx, dy)
    if (length > RADIUS) {
      dx = (dx / length) * RADIUS
      dy = (dy / length) * RADIUS
    }
    setKnob({ x: dx, y: dy })
    // A small dead zone, so resting a thumb on the stick does not creep the car.
    const axis = (v: number): number => (Math.abs(v) < 8 ? 0 : v / RADIUS)
    input.setTouch({ throttle: -axis(dy), steer: axis(dx) })
  }

  const release = (): void => {
    origin.current = null
    setKnob({ x: 0, y: 0 })
    input.setTouch({ throttle: 0, steer: 0 })
  }

  return (
    <div
      className="touch-stick"
      role="application"
      aria-label="Drive: drag up to go, down to brake, left and right to steer"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        const box = event.currentTarget.getBoundingClientRect()
        origin.current = { x: box.left + box.width / 2, y: box.top + box.height / 2, id: event.pointerId }
        move(event)
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span className="touch-stick__knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  )
}
