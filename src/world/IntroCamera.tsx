import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { carTelemetry } from './telemetry.ts'

export type FilmShot = 'gate' | 'close' | 'crane'

const smooth = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10)

/**
 * The intro film's camera. "close": low beside the parked car under the lamp, a slow push in.
 * "crane": one unbroken rise up and over the whole town for the title.
 */
export function IntroCamera({ shot }: { shot: FilmShot }) {
  const camera = useThree((state) => state.camera)
  const started = useRef(0)
  const from = useRef(new Vector3())
  const look = useRef(new Vector3())
  const scratch = useRef({ position: new Vector3(), target: new Vector3() })

  useEffect(() => {
    started.current = performance.now()
    from.current.copy(camera.position)
  }, [shot, camera])

  useFrame(() => {
    const { x, z } = carTelemetry
    const elapsed = (performance.now() - started.current) / 1000
    const { position, target } = scratch.current

    if (shot === 'gate') {
      // High over the lamp-lit island, drifting slowly round it, like a diorama on a table.
      const angle = 0.6 + elapsed * 0.03
      position.set(x + Math.sin(angle) * 13, 12.5, z - Math.cos(angle) * 13)
      target.set(x, 0, z)
    } else if (shot === 'close') {
      const t = Math.min(elapsed / 24, 1)
      position.set(x + 5.2 - t * 1.6, 2.4 - t * 0.4, z - 7.5 + t * 2.2)
      target.set(x, 1.0, z + 2.5)
    } else {
      const t = smooth(Math.min(elapsed / 8, 1))
      position.lerpVectors(from.current, new Vector3(x + 34, 64, z - 30), t)
      target.set(x * (1 - t), 0, (z + 2.5) * (1 - t) + -10 * t)
    }
    camera.position.copy(position)
    look.current.lerp(target, 0.08)
    camera.lookAt(look.current)
  })

  return null
}
