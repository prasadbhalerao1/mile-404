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
      // Like a game's shader precache: compile everything before it is first seen, but in small
      // batches with a frame between them, so the film playing over this stays smooth. Hidden
      // and off-camera objects are included (compiling skips what the camera would cull).
      const hidden: Object3D[] = []
      const culled: Object3D[] = []
      const meshes: Object3D[] = []
      scene.traverse((object) => {
        if (!object.visible) {
          hidden.push(object)
          object.visible = true
        }
        if (object.frustumCulled) {
          culled.push(object)
          object.frustumCulled = false
        }
        if ((object as Mesh).isMesh) meshes.push(object)
      })
      const restore = (): void => {
        for (const mesh of meshes) mesh.visible = true
        for (const object of hidden) object.visible = false
        for (const object of culled) object.frustumCulled = true
        hidden.length = 0
        culled.length = 0
      }
      warmup.onRelease = restore
      const frame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()))
      const textureList: Texture[] = []
      const seen = new Set<Texture>()
      for (const object of meshes) {
        for (const material of [(object as Mesh).material].flat()) {
          for (const texture of textures(material as Material)) {
            if (seen.has(texture)) continue
            seen.add(texture)
            textureList.push(texture)
          }
        }
      }
      const BATCHES = 16
      const total = BATCHES + Math.ceil(textureList.length / 6)
      let step = 0
      try {
        // One batch visible at a time. Nothing is drawn while this runs (the canvas does not render
        // until the town is warm, see WorldCanvas), so the toggling is never seen.
        const size = Math.ceil(meshes.length / BATCHES)
        for (let i = 0; i < BATCHES; i++) {
          // Released early (the film couldn't wait): the world is being drawn now, so never leave
          // anything hidden. Put everything back as it was and compile the rest in one pass.
          if (warmup.released) {
            restore()
            await renderer.compileAsync(scene, camera)
            break
          }
          const batch = new Set(meshes.slice(i * size, (i + 1) * size))
          for (const mesh of meshes) mesh.visible = batch.has(mesh)
          await renderer.compileAsync(scene, camera)
          warmup.setProgress(++step / total)
          if (!warmup.priority) await frame()
        }
        if (!warmup.released) for (const mesh of meshes) mesh.visible = true
        for (let i = 0; i < textureList.length; i += 6) {
          for (const texture of textureList.slice(i, i + 6)) renderer.initTexture(texture)
          warmup.setProgress(++step / total)
          if (!warmup.priority) await frame()
        }
      } catch {
        // A renderer that cannot precompile still draws; it just compiles as it goes.
      } finally {
        for (const object of hidden) object.visible = false
        for (const object of culled) object.frustumCulled = true
        warmup.setProgress(1)
        warmup.finish()
      }
    })()
  }, [quiet, ready, gl, scene, camera])

  return null
}
