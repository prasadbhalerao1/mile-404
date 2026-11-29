import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { film } from 'three/addons/tsl/display/FilmNode.js'
import { ssao } from 'three/addons/tsl/display/SSAONode.js'
import {
  builtinAOContext,
  float,
  mrt,
  normalView,
  packNormalToRGB,
  pass,
  sample,
  screenUV,
  smoothstep,
  unpackRGBToNormal,
} from 'three/tsl'
import { quality, useQuality } from './quality.ts'
import { RenderPipeline, UnsignedByteType, type WebGPURenderer } from 'three/webgpu'

/**
 * The film look, on the WebGPU node pipeline:
 * screen-space AO grounds every object (high tier only), bloom catches neon and chrome,
 * then grain and a soft vignette. Tone mapping happens at the pipeline output.
 */
export function Cinematic() {
  const { gl, scene, camera } = useThree()
  const renderer = gl as unknown as WebGPURenderer
  const { ao, bloom: glows, msaa } = useQuality()

  const pipeline = useMemo(() => {
    const renderPipeline = new RenderPipeline(renderer)
    const scenePass = pass(scene, camera, { samples: msaa })

    if (ao) {
      // Pre-pass: view-space normals for ambient occlusion.
      const prePass = pass(scene, camera)
      prePass.transparent = false
      prePass.setMRT(mrt({ output: packNormalToRGB(normalView) }))
      prePass.getTexture('output').type = UnsignedByteType
      const prePassNormal = sample((uv) => unpackRGBToNormal(prePass.getTextureNode().sample(uv)))
      const prePassDepth = prePass.getTextureNode('depth')

      const aoPass = ssao(prePassDepth, prePassNormal, camera)
      aoPass.radius.value = 1.2
      scenePass.contextNode = builtinAOContext(aoPass.getTextureNode().sample(screenUV).r)
    }
    const color = scenePass.getTextureNode('output')

    // Bloom stays on every tier: the neon and the night depend on it.
    const graded = glows ? color.add(bloom(color, 0.35, 0.4, 0.85)) : color
    const vignette = float(1).sub(smoothstep(0.35, 0.95, screenUV.sub(0.5).length().mul(1.25)).mul(0.45))
    renderPipeline.outputNode = film(graded.mul(vignette), float(0.18))
    return renderPipeline
  }, [renderer, scene, camera, ao, glows, msaa])

  useEffect(() => () => pipeline.dispose(), [pipeline])

  // Priority 1 takes over rendering from R3F's default loop.
  useFrame((_, delta) => {
    pipeline.render()
    quality.frame(delta)
  }, 1)

  return null
}
