import { BufferAttribute, BufferGeometry, Group, Mesh, type Material, type Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { canonical } from './canonical.ts'

// Downloaded models arrive as dozens of small meshes (a diner with its bread, its coffee machine,
// every chair), and each one is a draw call, twice with shadows. Flattening merges a model into one
// mesh per material, once, so a whole building costs a handful of draw calls.

const KEEP = ['position', 'normal', 'uv'] as const

/** Quantized (int16, normalized) attributes can't be transformed in place; copy them out as floats. */
function asFloat(attribute: BufferAttribute, itemSize: number, count: number): BufferAttribute {
  const out = new Float32Array(count * itemSize)
  for (let i = 0; i < count; i++) {
    out[i * itemSize] = attribute.getX(i)
    if (itemSize > 1) out[i * itemSize + 1] = attribute.getY(i)
    if (itemSize > 2) out[i * itemSize + 2] = attribute.getZ(i)
  }
  return new BufferAttribute(out, itemSize)
}

function prepared(mesh: Mesh): BufferGeometry | null {
  const source = (mesh.geometry as BufferGeometry).index ? (mesh.geometry as BufferGeometry).toNonIndexed() : (mesh.geometry as BufferGeometry)
  const position = source.getAttribute('position') as BufferAttribute | undefined
  if (!position) return null
  const count = position.count
  const g = new BufferGeometry()
  g.setAttribute('position', asFloat(position, 3, count))
  const normal = source.getAttribute('normal') as BufferAttribute | undefined
  if (normal) g.setAttribute('normal', asFloat(normal, 3, count))
  const uv = source.getAttribute('uv') as BufferAttribute | undefined
  g.setAttribute('uv', uv ? asFloat(uv, 2, count) : new BufferAttribute(new Float32Array(count * 2), 2))
  g.applyMatrix4(mesh.matrixWorld)
  if (!normal) g.computeVertexNormals()
  return g
}

const cache = new WeakMap<Object3D, Group>()

/** One mesh per material, in the model's own space. Cached per loaded scene. */
export function flatten(scene: Object3D): Group {
  const hit = cache.get(scene)
  if (hit) return hit
  scene.updateMatrixWorld(true)
  const byMaterial = new Map<Material, BufferGeometry[]>()
  scene.traverse((object) => {
    if (!(object instanceof Mesh) || Array.isArray(object.material)) return
    const g = prepared(object)
    if (!g) return
    // Grouped by the canonical material: parts that only differed in maps nobody sees now merge.
    const material = canonical(object.material)
    const list = byMaterial.get(material) ?? []
    list.push(g)
    byMaterial.set(material, list)
  })
  const group = new Group()
  for (const [material, parts] of byMaterial) {
    const merged = parts.length === 1 ? parts[0]! : mergeGeometries(parts.map((p) => {
      for (const name of Object.keys(p.attributes)) if (!(KEEP as readonly string[]).includes(name)) p.deleteAttribute(name)
      return p
    }))
    if (!merged) continue
    merged.computeBoundingSphere()
    const mesh = new Mesh(merged, material)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
  }
  cache.set(scene, group)
  return group
}
