import { useEffect, useRef } from 'react'
import { carTelemetry } from '../world/telemetry.ts'
import { BUILDINGS, HALF_SIZE, LOTS, ROADS, STOPS, type Rect } from '../world/town.ts'
import './minimap.css'

const SIZE = 180
const SCALE = 1.25 // pixels per metre
const RANGE = SIZE / 2 / SCALE
const SPAN = HALF_SIZE * 2
/** The town and its neighbours on every side: it loops, so the radar shows the road carrying on. */
const LAPS = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i * SPAN, j * SPAN] as const))
/** The shortest way round a town that loops. */
const across = (d: number): number => d - SPAN * Math.round(d / SPAN)

interface MinimapProps {
  readonly target: { x: number; z: number } | null
  readonly night: boolean
}

/**
 * A GTA-style radar in the bottom-left corner: it rotates with the car, so "up" is always where
 * you're heading. Shows the street, buildings, places to stop and the current objective.
 */
export function Minimap({ target, night }: MinimapProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const props = useRef({ target, night })
  useEffect(() => {
    props.current = { target, night }
  }, [target, night])

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const ratio = Math.min(window.devicePixelRatio, 2)
    ctx.canvas.width = SIZE * ratio
    ctx.canvas.height = SIZE * ratio
    let frame = 0

    const draw = (): void => {
      const { x, z, heading } = carTelemetry
      const { target: goal, night: dark } = props.current
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, SIZE, SIZE)
      ctx.save()
      ctx.beginPath()
      ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 3, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = dark ? '#151a22' : '#7b6a4c'
      ctx.fillRect(0, 0, SIZE, SIZE)

      // World to radar: centred on the car, rotated so the car always points up.
      ctx.translate(SIZE / 2, SIZE / 2)
      ctx.rotate(heading + Math.PI)
      ctx.scale(-SCALE, SCALE)
      ctx.translate(-x, -z)

      // Only the laps within the radar's reach are drawn.
      for (const [ox, oz] of LAPS) {
        if (Math.abs(x - ox) > HALF_SIZE + RANGE * 1.5 || Math.abs(z - oz) > HALF_SIZE + RANGE * 1.5) continue
        const fill = (r: Rect): void => ctx.fillRect(r.x0 + ox, r.z0 + oz, r.x1 - r.x0, r.z1 - r.z0)
        ctx.fillStyle = dark ? '#23282f' : '#8e7d5e'
        LOTS.forEach(fill)
        ctx.fillStyle = dark ? '#2d333d' : '#3a3733'
        ROADS.forEach(fill)
        ctx.fillStyle = dark ? '#565c66' : '#d8cfb8'
        BUILDINGS.forEach(fill)
        ctx.fillStyle = '#ffcf7a'
        for (const stop of STOPS) {
          ctx.beginPath()
          ctx.arc(stop.x + ox, stop.z + oz, 2.2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.restore()

      // Objective marker: drawn on the rim when it is off the radar.
      if (goal) {
        const dx = across(goal.x - x)
        const dz = across(goal.z - z)
        const local = Math.atan2(dx, dz) - heading
        const distance = Math.min(Math.hypot(dx, dz), RANGE - 6) * SCALE
        const px = SIZE / 2 - Math.sin(local) * distance
        const py = SIZE / 2 - Math.cos(local) * distance
        ctx.fillStyle = '#ff5a3c'
        ctx.strokeStyle = '#1a1a1a'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(px, py, 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }

      // The car, always at the centre pointing up.
      ctx.fillStyle = '#fff6dd'
      ctx.beginPath()
      ctx.moveTo(SIZE / 2, SIZE / 2 - 8)
      ctx.lineTo(SIZE / 2 + 6, SIZE / 2 + 7)
      ctx.lineTo(SIZE / 2, SIZE / 2 + 3)
      ctx.lineTo(SIZE / 2 - 6, SIZE / 2 + 7)
      ctx.closePath()
      ctx.fill()

      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="minimap" aria-hidden="true">
      <canvas ref={canvas} style={{ width: SIZE, height: SIZE }} />
      <span className="minimap__north">HOLLOW MILE</span>
    </div>
  )
}
