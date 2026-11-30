import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import { Vector3 } from 'three'
import { TELEGRAM_TIMES as T } from '../../lore/telegram.ts'
import { BARRICADE_X, END, film, poseAt } from './drive.ts'

type V3 = [number, number, number]

interface Shot {
  /** When the shot starts, in film seconds. */
  readonly from: number
  /** Camera position and target for the car's pose at time t. */
  readonly frame: (car: { x: number; z: number; heading: number }, t: number) => { eye: V3; at: V3 }
}

const forward = (h: number): [number, number] => [Math.sin(h), Math.cos(h)]
/** The driver's side: left of the direction of travel. */
const left = (h: number): [number, number] => [Math.cos(h), -Math.sin(h)]

// The shot list. Each shot is one slow, continuous move; between shots the film cuts, as film does.
const SHOTS: Shot[] = [
  // Alongside on Interstate 40, from the driver's side and a little ahead: the car, the night.
  {
    from: T.drive,
    frame: (c) => {
      const [fx, fz] = forward(c.heading)
      const [lx, lz] = left(c.heading)
      return { eye: [c.x + lx * 7 + fx * 5, 2.4, c.z + lz * 7 + fz * 5], at: [c.x + fx * 2, 0.9, c.z + fz * 2] }
    },
  },
  // High behind the car: the headlights find the visitor's road painted on the lane ahead.
  {
    from: T.drive + 6.5,
    frame: (c) => {
      const [fx, fz] = forward(c.heading)
      return { eye: [c.x - fx * 8, 3.4, c.z - fz * 8], at: [c.x + fx * 18, 0, c.z + fz * 18] }
    },
  },
  // Waiting at the shoved-aside barricade: the car turns off and comes through the gap.
  { from: T.drive + 12, frame: (c) => ({ eye: [BARRICADE_X - 9, 3, END.z - 9], at: [c.x, 0.9, c.z] }) },
  // High over the lot, sinking slowly, as the car rolls in and stops.
  {
    from: T.drive + 18.5,
    frame: (c, t) => {
      const k = Math.min(1, (t - T.drive - 18.5) / 9)
      return { eye: [END.x + 17, 15 - k * 6, END.z - 15 + k * 3], at: [c.x - 2, 0.6, c.z] }
    },
  },
  // The ending: level with the driver's window.
  {
    from: T.ending,
    frame: () => {
      const [fx, fz] = forward(END.heading)
      const [lx, lz] = left(END.heading)
      return { eye: [END.x + fx * 5.5 + lx * 4.5, 1.6, END.z + fz * 5.5 + lz * 4.5], at: [END.x + lx * 0.8, 1.25, END.z + lz * 0.8] }
    },
  },
]

/** Drives the camera through "The Telegram"; the game camera takes over smoothly after. */
export function FilmCamera() {
  const camera = useThree((state) => state.camera)
  const look = useMemo(() => new Vector3(), [])
  useFrame(() => {
    if (!film.active) return
    const t = film.t
    let shot = SHOTS[0]!
    for (const s of SHOTS) if (t >= s.from) shot = s
    // Every shot is a smooth function of the film's clock, so the picture moves as smoothly as the
    // frames arrive: no easing to lag behind the car, no snapping.
    const { eye, at } = shot.frame(poseAt(t), t)
    camera.position.set(...eye)
    camera.lookAt(look.set(...at))
  })
  return null
}
