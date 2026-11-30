import { CanvasTexture, DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, RGBAFormat, SRGBColorSpace } from 'three'

let sky: DataTexture | undefined
let backdrop: CanvasTexture | undefined

/** A small reflection map for the black Cadillac's paint and chrome, with no network request. */
export function roadSky(): DataTexture {
  if (sky) return sky
  const width = 128
  const height = 64
  const pixels = new Uint16Array(width * height * 4)
  for (let y = 0; y < height; y++) {
    const elevation = (y + 0.5) / height
    const horizon = Math.exp(-((elevation - 0.5) ** 2) * 95)
    for (let x = 0; x < width; x++) {
      const azimuth = x / width * Math.PI * 2
      const key = Math.max(0, Math.cos(azimuth - 2.25)) ** 18 * horizon * 1.8
      const rim = Math.max(0, Math.cos(azimuth + 0.58)) ** 8 * horizon * 0.75
      const i = (y * width + x) * 4
      pixels[i] = DataUtils.toHalfFloat((0.055 + horizon * 0.08 + key * 0.48 + rim) * 0.72)
      pixels[i + 1] = DataUtils.toHalfFloat((0.078 + horizon * 0.1 + key * 0.74 + rim * 0.53) * 0.72)
      pixels[i + 2] = DataUtils.toHalfFloat((0.128 + horizon * 0.13 + key + rim * 0.27) * 0.72)
      pixels[i + 3] = DataUtils.toHalfFloat(1)
    }
  }
  sky = new DataTexture(pixels, width, height, RGBAFormat, HalfFloatType)
  sky.mapping = EquirectangularReflectionMapping
  sky.magFilter = sky.minFilter = LinearFilter
  sky.needsUpdate = true
  return sky
}

/** The painted desert horizon. It wraps around the moving camera without a visible edge. */
export function roadBackdrop(): CanvasTexture {
  if (backdrop) return backdrop
  const canvas = document.createElement('canvas')
  const width = canvas.width = 1024
  const height = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(width, height)
  for (let x = 0; x < width; x++) {
    const a = (x + 0.5) / width * Math.PI * 2
    const dust = 0.5 + 0.5 * Math.cos(a + 0.95)
    const cloudBase = 0.43 + Math.sin(a * 3) * 0.025 + Math.sin(a * 11 + 0.6) * 0.013
    const ridge = 0.503 - Math.max(0, Math.sin(a * 4 + 1.45) * 0.52 + Math.sin(a * 7) * 0.34 + Math.cos(a * 13) * 0.14) * 0.023
    for (let y = 0; y < height; y++) {
      const h = (y + 0.5) / height
      const glow = Math.exp(-((h - 0.49) ** 2) * 115)
      const band = Math.exp(-((h - cloudBase) ** 2) * 1900) * (0.4 + dust * 0.6)
      const ground = h >= ridge
      const i = (y * width + x) * 4
      image.data[i] = ground ? 14 + glow * 5 : 9 + glow * (14 + 10 * dust) - band * 2
      image.data[i + 1] = ground ? 21 + glow * 6 : 15 + glow * (21 + 2 * dust) - band * 3
      image.data[i + 2] = ground ? 31 + glow * 8 : 27 + glow * (23 - 4 * dust) - band * 5
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  backdrop = new CanvasTexture(canvas)
  backdrop.mapping = EquirectangularReflectionMapping
  backdrop.colorSpace = SRGBColorSpace
  return backdrop
}
