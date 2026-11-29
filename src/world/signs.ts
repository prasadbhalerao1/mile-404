import { CanvasTexture, SRGBColorSpace } from 'three'

export interface SignStyle {
  readonly background: string
  readonly ink: string
  readonly font: string
  readonly border?: string
}

/** Paint lettering onto a canvas so signs read as real painted metal, not floating text. */
export function signTexture(lines: readonly string[], style: SignStyle, width = 1024, height = 256): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas unavailable')

  ctx.fillStyle = style.background
  ctx.fillRect(0, 0, width, height)
  if (style.border) {
    ctx.strokeStyle = style.border
    ctx.lineWidth = height * 0.05
    ctx.strokeRect(height * 0.06, height * 0.06, width - height * 0.12, height - height * 0.12)
  }

  ctx.fillStyle = style.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const lineHeight = height / (lines.length + 0.6)
  lines.forEach((line, index) => {
    let size = lineHeight * (index === 0 ? 0.78 : 0.5)
    ctx.font = `${size}px ${style.font}`
    while (ctx.measureText(line).width > width * 0.86 && size > 8) {
      size -= 2
      ctx.font = `${size}px ${style.font}`
    }
    ctx.fillText(line, width / 2, lineHeight * (index + 0.8))
  })

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
