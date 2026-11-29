// The townspeople: faceless 1961 Sunday-best silhouettes, from two scanned figures (Sketchfab,
// CC BY, docs/ASSET_CREDITS.md). Feet at the origin, facing +z. Each kind is one merged geometry,
// drawn instanced, coloured dark cloth with a pale, blank head.
//
// figureGeometry() hands back its geometry at once and fills it when the model arrives, so every
// caller (instanced crowds, film props) can be built synchronously and simply appears when ready.

import { BufferAttribute, BufferGeometry, Color, Mesh, type Object3D } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export type FigureKind = 'man' | 'woman' | 'child'

const CLOTH = new Color('#1b1a19')
// Pale, so the blank faces catch any light in the dark.
const SKIN = new Color('#d9d3c5')

const SOURCE: Record<FigureKind, { model: string; height: number }> = {
  man: { model: 'fig_man', height: 1.85 },
  woman: { model: 'fig_woman', height: 1.7 },
  child: { model: 'fig_woman', height: 1.15 },
}

const cache = new Map<FigureKind, BufferGeometry>()
const loads = new Map<string, Promise<BufferGeometry>>()

function load(model: string): Promise<BufferGeometry> {
  let pending = loads.get(model)
  if (!pending) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    pending = loader.loadAsync(`/assets/models/${model}.glb`).then(({ scene }) => {
      scene.updateMatrixWorld(true)
      const parts: BufferGeometry[] = []
      scene.traverse((o: Object3D) => {
        if (!(o instanceof Mesh)) return
        const g = (o.geometry as BufferGeometry).index ? (o.geometry as BufferGeometry).toNonIndexed() : (o.geometry as BufferGeometry).clone()
        for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
        g.morphAttributes = {}
        parts.push(g.applyMatrix4(o.matrixWorld))
      })
      return mergeGeometries(parts)!
    })
    loads.set(model, pending)
  }
  return pending
}

/** Stand the merged model on the origin at `height`, and paint cloth below the neck, skin above. */
function shape(source: BufferGeometry, height: number): BufferGeometry {
  const g = source.clone()
  g.computeBoundingBox()
  const box = g.boundingBox!
  const scale = height / (box.max.y - box.min.y)
  g.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
  g.scale(scale, scale, scale)
  const position = g.getAttribute('position')
  const colors = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const c = position.getY(i) > height * 0.86 ? SKIN : CLOTH
    colors.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new BufferAttribute(colors, 3))
  return g
}

export function figureGeometry(kind: FigureKind): BufferGeometry {
  let geometry = cache.get(kind)
  if (!geometry) {
    // A single zero-size triangle until the model arrives: valid to draw, and invisible.
    const target = new BufferGeometry()
    for (const name of ['position', 'normal', 'color']) target.setAttribute(name, new BufferAttribute(new Float32Array(9), 3))
    geometry = target
    cache.set(kind, target)
    const { model, height } = SOURCE[kind]
    void load(model).then((source) => {
      const shaped = shape(source, height)
      target.setAttribute('position', shaped.getAttribute('position'))
      target.setAttribute('normal', shaped.getAttribute('normal'))
      target.setAttribute('color', shaped.getAttribute('color'))
      target.computeBoundingSphere()
      target.computeBoundingBox()
      // Drop any GPU buffers built for the placeholder so the renderer uploads the real figure.
      target.dispose()
    })
  }
  return geometry
}
