import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import { Vector3 } from 'three'
import { TELEGRAM_TIMES as T } from '../../lore/telegram.ts'
import { END, INTERSTATE_X, SIGN_Z, film, poseAt } from './drive.ts'

interface Shot {
  /** When the shot starts, in film seconds. */
  readonly from: number
  /** Camera position and target for the car's pose at time t. */
  readonly frame: (car: { x: number; z: number; heading: number }, t: number) => { eye: [number, number, number]; at: [number, number, number] }
}

const forward = (h: number): [number, number] => [Math.sin(h), Math.cos(h)]
/** The driver's side: left of the direction of travel. */
const left = (h: number): [number, number] => [Math.cos(h), -Math.sin(h)]

// The shot list. Cuts are hard, as in the film's own grammar; within a shot the camera moves.
const SHOTS: Shot[] = [
  // Low beside the front wheel on Interstate 40, the dashes streaming past.
  {
    from: T.drive,
    frame: (c) => {
      const [fx, fz] = forward(c.heading)
      const [lx, lz] = left(c.heading)
      return { eye: [c.x - lx * 4.2 + fx * 3.5, 1.1, c.z - lz * 4.2 + fz * 3.5], at: [c.x + fx * 6, 0.9, c.z + fz * 6] }
    },
  },
  // From beyond the gantry, looking back up the road: the sign overhead, the car coming under it.
  { from: T.drive + 5.6, frame: (c) => ({ eye: [INTERSTATE_X - 3.5, 2.2, SIGN_Z - 16], at: [c.x, 2.4, c.z] }) },
  // Behind the car, low, through the turn and down the back road toward the barricade.
  {
    from: T.drive + 11.2,
    frame: (c) => {
      const [fx, fz] = forward(c.heading)
      return { eye: [c.x - fx * 8.5, 2.6, c.z - fz * 8.5], at: [c.x + fx * 12, 1.2, c.z + fz * 12] }
    },
  },
  // High over the lot as the car rolls in and stops.
  { from: T.drive + 20.5, frame: (c, t) => ({ eye: [END.x + 16, 13 - (t - T.drive - 20.5) * 0.4, END.z - 14], at: [c.x - 3, 0.6, c.z + 2] }) },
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
  const scratch = useMemo(() => new Vector3(), [])
  useFrame(() => {
    if (!film.active) return
    const t = film.t
    const shot = [...SHOTS].reverse().find((s) => t >= s.from) ?? SHOTS[0]!
    const { eye, at } = shot.frame(poseAt(t), t)
    camera.position.set(...eye)
    camera.lookAt(scratch.set(...at))
  })
  return null
}
