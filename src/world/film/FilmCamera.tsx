import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo } from 'react'
import { PerspectiveCamera, Vector3 } from 'three'
import { TELEGRAM_TIMES as T } from '../../lore/telegram.ts'
import { reducedMotion } from '../haunt/scares.ts'
import { BARRICADE_X, END, film, poseAt } from './drive.ts'

type V3 = [number, number, number]

interface Shot {
  /** When the shot starts, in film seconds. */
  readonly from: number
  readonly lens: number
  /** Camera position and target for the car's pose at time t. */
  readonly frame: (car: { x: number; z: number; heading: number }, t: number) => { eye: V3; at: V3 }
}

const forward = (h: number): [number, number] => [Math.sin(h), Math.cos(h)]
/** The driver's side: left of the direction of travel. */
const left = (h: number): [number, number] => [Math.cos(h), -Math.sin(h)]

function setLens(camera: PerspectiveCamera, fov: number): void {
  if (camera.fov === fov) return
  camera.fov = fov
  camera.updateProjectionMatrix()
}

// The shot list. Each shot is one slow, continuous move; between shots the film cuts, as film does.
const SHOTS: Shot[] = [
  // Alongside on Interstate 40, from the driver's side and a little ahead: the car, the night.
  {
    from: T.drive,
    lens: 37,
    frame: (c, t) => {
      const [fx, fz] = forward(c.heading)
      const [lx, lz] = left(c.heading)
      const pull = Math.min(1, Math.max(0, (t - T.drive) / 6.5))
      return {
        eye: [c.x + lx * (8.1 + pull * 1.5) + fx * 4.2, 2.2 + pull * 0.75, c.z + lz * (8.1 + pull * 1.5) + fz * 4.2],
        at: [c.x + fx * 0.52, 0.89, c.z + fz * 0.52],
      }
    },
  },
  // High behind the car: the headlights find the visitor's road painted on the lane ahead.
  {
    from: T.drive + 6.5,
    lens: 35,
    frame: (c) => {
      const [fx, fz] = forward(c.heading)
      return { eye: [c.x - fx * 8, 3.4, c.z - fz * 8], at: [c.x + fx * 18, 0, c.z + fz * 18] }
    },
  },
  // Waiting at the shoved-aside barricade: the car turns off and comes through the gap.
  { from: T.drive + 12, lens: 38, frame: (c) => ({ eye: [BARRICADE_X - 13, 3.1, END.z - 10], at: [c.x, 1.05, c.z] }) },
  // High over the lot, sinking slowly, as the car rolls in and stops.
  {
    from: T.drive + 18.5,
    lens: 40,
    frame: (c, t) => {
      const k = Math.min(1, Math.max(0, (t - T.drive - 18.5) / 9))
      return { eye: [END.x + 17, 16 - k * 6, END.z - 15 + k * 3], at: [c.x - 2, 0.6, c.z + 1.5] }
    },
  },
  // The ending: level with the driver's window.
  {
    from: T.ending,
    lens: 33,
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
  useLayoutEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return
    const lens = camera.fov
    return () => setLens(camera, lens)
  }, [camera])
  useFrame(({ camera }) => {
    if (!film.active) return
    const t = film.t
    let shot = SHOTS[0]!
    for (const s of SHOTS) if (t >= s.from) shot = s
    // Every shot is a smooth function of the film's clock, so the picture moves as smoothly as the
    // frames arrive: no easing to lag behind the car, no snapping.
    const { eye, at } = shot.frame(poseAt(t), reducedMotion() ? shot.from : t)
    camera.position.set(...eye)
    look.set(...at)
    if (camera instanceof PerspectiveCamera) {
      const portrait = Math.min(1, Math.max(0, (1.28 - camera.aspect) / 0.78))
      setLens(camera, shot.lens + portrait * 16)
      // Keep both ends of the car in reach of a portrait frame without making the other shots flat.
      if (shot === SHOTS[0]) camera.position.sub(look).multiplyScalar(1 + portrait * 0.35).add(look)
    }
    camera.lookAt(look)
  })
  return null
}
