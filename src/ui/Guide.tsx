import { useEffect, useRef } from 'react'
import { CAMERA_OFFSET } from '../world/camera.ts'
import { carTelemetry } from '../world/telemetry.ts'
import './guide.css'

interface GuideProps {
  /** Where the current goal is, and what to call it. Null hides the guide. */
  readonly target: { x: number; z: number; label: string } | null
}

// The fixed camera looks along -offset; on screen, "up" is that direction flattened onto the ground.
const fx = -CAMERA_OFFSET.x
const fz = -CAMERA_OFFSET.z
const flen = Math.hypot(fx, fz)
const UP = { x: fx / flen, z: fz / flen }
const RIGHT = { x: -UP.z, z: UP.x }
/** Inside this distance the place itself (its pool of light, its prompt) takes over. */
const NEAR = 16
const YARDS_PER_METRE = 1.094

/**
 * A small arrow at the edge of the screen pointing at the current goal, with its name and distance.
 * Updated straight from the car's telemetry every frame, without re-rendering React.
 */
export function Guide({ target }: GuideProps) {
  const root = useRef<HTMLDivElement>(null)
  const arrow = useRef<HTMLSpanElement>(null)
  const distance = useRef<HTMLSpanElement>(null)
  const goal = useRef(target)

  useEffect(() => {
    goal.current = target
  }, [target])

  useEffect(() => {
    let frame = 0
    const tick = (): void => {
      frame = requestAnimationFrame(tick)
      const element = root.current
      const t = goal.current
      if (!element) return
      if (!t) {
        element.dataset.shown = 'false'
        return
      }
      const dx = t.x - carTelemetry.x
      const dz = t.z - carTelemetry.z
      const metres = Math.hypot(dx, dz)
      element.dataset.shown = String(metres > NEAR)
      // Screen-space bearing: x to the right, y up the screen.
      const sx = dx * RIGHT.x + dz * RIGHT.z
      const sy = dx * UP.x + dz * UP.z
      const angle = Math.atan2(sx, sy)
      if (arrow.current) arrow.current.style.transform = `rotate(${angle}rad)`
      // Pinned to an ellipse inside the screen edge, on the side the goal lies.
      element.style.setProperty('--gx', String(Math.sin(angle)))
      element.style.setProperty('--gy', String(-Math.cos(angle)))
      if (distance.current) distance.current.textContent = `${Math.round((metres * YARDS_PER_METRE) / 10) * 10} yd`
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div ref={root} className="guide" data-shown="false" aria-hidden="true">
      <span ref={arrow} className="guide__arrow">
        ▲
      </span>
      <span className="guide__label">
        {target?.label} · <span ref={distance} />
      </span>
    </div>
  )
}
