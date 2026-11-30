import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useState } from 'react'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { film } from 'three/addons/tsl/display/FilmNode.js'
import { ssao } from 'three/addons/tsl/display/SSAONode.js'
import {
  builtinAOContext,
  dot,
  float,
  mix,
  mrt,
  normalView,
  packNormalToRGB,
  pass,
  sample,
  screenUV,
  smoothstep,
  unpackRGBToNormal,
  uniform,
  vec3,
  vec4,
} from 'three/tsl'
import { quality, useQuality } from './quality.ts'
import { RenderPipeline, UnsignedByteType, type WebGPURenderer } from 'three/webgpu'
import { reducedMotion } from './haunt/scares.ts'

function gradeToward(uniform: { value: number }, target: number, delta: number): void {
  uniform.value += (target - uniform.value) * Math.min(1, delta * 1.2)
}

/**
 * The film look, on the WebGPU node pipeline:
 * screen-space AO grounds every object (high tier only), bloom catches neon and chrome,
 * then grain and a soft vignette. Tone mapping happens at the pipeline output.
 */
export function Cinematic({ night }: { night: boolean }) {
  const { gl, scene, camera } = useThree()
  const renderer = gl as unknown as WebGPURenderer
  const { ao, bloom: glows, msaa } = useQuality()
  const [nightGrade] = useState(() => uniform(night ? 1 : 0))
  const grain = useMemo(() => (reducedMotion() ? 0 : 0.075), [])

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
      aoPass.radius.value = 1.45
      scenePass.contextNode = builtinAOContext(aoPass.getTextureNode().sample(screenUV).r)
    }
    const color = scenePass.getTextureNode('output')

    const luminance = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722))
    const shadows = float(1).sub(smoothstep(0.025, 0.44, luminance))
    const highlights = smoothstep(0.34, 1.8, luminance)
    // Keep faces, chrome and paper readable when the scene goes cold. Tungsten stays warm.
    const shadowTint = mix(vec3(1.015, 1, 0.965), vec3(0.91, 1.01, 1.12), nightGrade)
    const highlightTint = vec3(1.06, 1.015, 0.935)
    const grade = color.rgb.mul(mix(vec3(1), shadowTint, shadows)).mul(mix(vec3(1), highlightTint, highlights))
    const halo = glows ? bloom(color, 0.48, 0.36, 0.88).rgb.mul(mix(0.34, 1, nightGrade)) : vec3(0)
    const vignette = float(1).sub(smoothstep(0.33, 0.76, screenUV.sub(0.5).length()).mul(0.31))
    renderPipeline.outputNode = film(vec4(grade.add(halo).mul(vignette), color.a), float(grain))
    return renderPipeline
  }, [renderer, scene, camera, ao, glows, msaa, nightGrade, grain])

  useEffect(() => () => pipeline.dispose(), [pipeline])

  // Priority 1 takes over rendering from R3F's default loop.
  useFrame((_, delta) => {
    gradeToward(nightGrade, night ? 1 : 0, delta)
    pipeline.render()
    quality.frame(delta)
  }, 1)

  return null
}
