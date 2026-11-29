import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { CAMERA_OFFSET, LOOK_HEIGHT } from './camera.ts'
import { carTelemetry } from './telemetry.ts'

/** 'telegram' hands the camera to the 404 film's own shot list (film/FilmCamera.tsx). */
export type FilmShot = 'gate' | 'crane' | 'settle' | 'telegram'

const smooth = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10)

// Every shot looks at the car from the driving camera's own bearing, only nearer or farther,
// so the film never cuts to a new angle and lands exactly where play begins.
const SHOTS: Record<Exclude<FilmShot, 'telegram'>, { distance: (elapsed: number) => number; blend: number }> = {
  // Close over the lamp-lit car, breathing very slightly while the town streams in.
  gate: { distance: (s) => 0.58 + Math.sin(s * 0.35) * 0.015, blend: 0.01 },
  // Behind the film: one slow rise until the whole town is under the camera.
  crane: { distance: (s) => 0.6 + 1.3 * smooth(Math.min(s / 28, 1)), blend: 1.5 },
  // The title: the camera comes down to the driving position, and the game starts there.
  settle: { distance: () => 1, blend: 6 },
}

/** The intro film's camera, from the loading gate to the hand-over to the driving camera. */
export function IntroCamera({ shot }: { shot: Exclude<FilmShot, 'telegram'> }) {
  const camera = useThree((state) => state.camera)
  const started = useRef(0)
  const from = useRef(new Vector3())
  const scratch = useRef({ pose: new Vector3(), look: new Vector3() })

  useEffect(() => {
    started.current = performance.now()
    from.current.copy(camera.position)
  }, [shot, camera])

  useFrame(() => {
    const { x, z } = carTelemetry
    const elapsed = (performance.now() - started.current) / 1000
    const { pose, look } = scratch.current
    const { distance, blend } = SHOTS[shot]
    const k = distance(elapsed)
    pose.set(x + CAMERA_OFFSET.x * k, CAMERA_OFFSET.y * k, z + CAMERA_OFFSET.z * k)
    // Ease out of wherever the last shot left the camera, so no shot change is ever a cut.
    camera.position.lerpVectors(from.current, pose, smooth(Math.min(elapsed / blend, 1)))
    camera.lookAt(look.set(x, LOOK_HEIGHT, z))
  })

  return null
}
