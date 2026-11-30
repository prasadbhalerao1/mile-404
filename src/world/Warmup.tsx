import { useProgress } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import type { WebGPURenderer } from 'three/webgpu'
import { PARTS, useAllArrived, warmup } from './warmState.ts'

/** Placed at the end of each Suspense boundary: it mounts only once that part has loaded. */
export function Arrived({ part }: { part: (typeof PARTS)[number] }) {
  useEffect(() => warmup.arrive(part), [part])
  return null
}

/** Mount inside the Canvas. It waits for every part to arrive and every loader to go quiet. */
export function Warmup() {
  const { gl, scene, camera } = useThree()
  const ready = useAllArrived()
  // Polled rather than subscribed: the loader's store updates while other components render.
  const [quiet, setQuiet] = useState(false)
  useEffect(() => {
    const timer = window.setInterval(() => setQuiet(!useProgress.getState().active), 250)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (warmup.done || warmup.running || warmup.released || !quiet || !ready) return
    warmup.running = true
    const renderer = gl as unknown as WebGPURenderer
    void (async () => {
      try {
        // Use the first camera's regular material variants. Offscreen and hidden detail can
        // enter with its neighbourhood, without forcing a town-wide upload under the gate.
        await renderer.compileAsync(scene, camera)
      } catch {
        // A renderer that cannot precompile still draws; it just compiles as it goes.
      } finally {
        warmup.setProgress(1)
        warmup.finish()
      }
    })()
  }, [quiet, ready, gl, scene, camera])

  return null
}
