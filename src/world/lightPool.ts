import { CanvasTexture } from 'three'

let texture: CanvasTexture | undefined

/** One projected falloff for every street lamp. Its alpha fades before the edge of the quad. */
export function lightPool(): CanvasTexture {
  if (texture) return texture
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const falloff = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  falloff.addColorStop(0, 'rgba(255,255,255,1)')
  falloff.addColorStop(0.34, 'rgba(255,255,255,0.51)')
  falloff.addColorStop(0.7, 'rgba(255,255,255,0.10)')
  falloff.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = falloff
  ctx.fillRect(0, 0, 64, 64)
  texture = new CanvasTexture(canvas)
  return texture
}
