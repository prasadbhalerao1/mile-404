// Flat black shapes for the homepage's silhouettes: people behind curtains, a figure seated at a
// wheel. The homepage's ghosts are only ever shapes; the pale faces belong to the 404.

import { CanvasTexture, MeshBasicMaterial, SRGBColorSpace } from 'three'

function paint(draw: (g: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const g = canvas.getContext('2d')!
  g.fillStyle = '#000'
  draw(g)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** A person standing, arms at their sides, seen through a curtain. */
export function standingTexture(): CanvasTexture {
  return paint((g) => {
    g.beginPath()
    g.ellipse(64, 46, 17, 21, 0, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.moveTo(44, 74)
    g.quadraticCurveTo(64, 64, 84, 74)
    g.lineTo(96, 150)
    g.lineTo(88, 256)
    g.lineTo(40, 256)
    g.lineTo(32, 150)
    g.closePath()
    g.fill()
  })
}

/** Someone seated at a steering wheel: the visitor, as the town sees them. */
export function seatedTexture(): CanvasTexture {
  return paint((g) => {
    g.beginPath()
    g.ellipse(52, 70, 16, 20, 0, 0, Math.PI * 2)
    g.fill()
    g.beginPath()
    g.moveTo(30, 100)
    g.quadraticCurveTo(52, 90, 74, 100)
    g.lineTo(84, 200)
    g.lineTo(20, 200)
    g.closePath()
    g.fill()
    // Arms reaching to the wheel, and the wheel itself.
    g.lineWidth = 9
    g.strokeStyle = '#000'
    g.beginPath()
    g.moveTo(70, 120)
    g.lineTo(104, 150)
    g.stroke()
    g.lineWidth = 6
    g.beginPath()
    g.ellipse(108, 150, 9, 26, 0, 0, Math.PI * 2)
    g.stroke()
  })
}

/** A silhouette card: black, cut out by its own alpha. */
export function silhouetteMaterial(map: CanvasTexture): MeshBasicMaterial {
  return new MeshBasicMaterial({ map, transparent: true, alphaTest: 0.5, color: '#000000', depthWrite: true, toneMapped: false })
}
