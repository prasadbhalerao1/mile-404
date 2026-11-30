import { useProgress } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import type { Material, Mesh, Object3D, Texture } from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { PARTS, useAllArrived, warmup } from './warmState.ts'

// Everything the town will ever draw is compiled and uploaded once, behind the gate, so no shot of
// the film and no moment of play is the first time the GPU sees something. A shader compiled
// mid-film is a visible stall; here it happens while the visitor is still reading the gate.

function textures(material: Material): Texture[] {
  return Object.values(material).filter((value): value is Texture => Boolean(value && (value as Texture).isTexture))
}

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
    if (warmup.done || warmup.running || !quiet || !ready) return
    warmup.running = true
    const renderer = gl as unknown as WebGPURenderer
    void (async () => {
      // Objects hidden until later (night pieces, the red line) are compiled too.
      const hidden: Object3D[] = []
      // And everything outside the gate camera's view: compiling skips what the camera would cull,
      // which is most of the town. (The same idea as rendering the scene into a cube camera.)
      const culled: Object3D[] = []
      scene.traverse((object) => {
        if (!object.visible) {
          hidden.push(object)
          object.visible = true
        }
        if (object.frustumCulled) {
          culled.push(object)
          object.frustumCulled = false
        }
      })
      try {
        await renderer.compileAsync(scene, camera)
        const seen = new Set<Texture>()
        scene.traverse((object) => {
          const mesh = object as Mesh
          if (!mesh.material) return
          for (const material of [mesh.material].flat()) {
            for (const texture of textures(material)) {
              if (seen.has(texture)) continue
              seen.add(texture)
              renderer.initTexture(texture)
            }
          }
        })
      } catch {
        // A renderer that cannot precompile still draws; it just compiles as it goes.
      } finally {
        for (const object of hidden) object.visible = false
        for (const object of culled) object.frustumCulled = true
        warmup.finish()
      }
    })()
  }, [quiet, ready, gl, scene, camera])

  return null
}
