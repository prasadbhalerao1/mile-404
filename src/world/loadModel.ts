import { useGLTF } from '@react-three/drei'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { WebGPURenderer } from 'three/webgpu'

// Every model in the town loads through here: meshopt geometry and KTX2 (Basis) textures, which
// upload to the GPU compressed and transcode in a worker (tools/assets/ktx.mjs makes them).

export const ktx2 = new KTX2Loader().setTranscoderPath('/basis/')

// Preloads asked for at import time wait here: KTX2 can't transcode until it knows the GPU.
let supported = false
const queued: string[] = []

/** Call once the renderer is initialised; releases any preloads that were waiting for it. */
export function supportKtx2(renderer: WebGPURenderer): void {
  ktx2.detectSupport(renderer as never)
  supported = true
  for (const url of queued.splice(0)) preloadModel(url)
}

const extend = (loader: GLTFLoader): void => {
  loader.setKTX2Loader(ktx2)
}

type Model = Extract<ReturnType<typeof useGLTF>, { scene: unknown }>

export function useModel(url: string): Model {
  return useGLTF(url, false, true, extend as never) as Model
}

export function preloadModel(url: string): void {
  if (!supported) {
    queued.push(url)
    return
  }
  useGLTF.preload(url, false, true, extend as never)
}
