import { Color, MeshStandardMaterial, type Material, type Texture } from 'three'

// Few shaders, the way stutter-free games do it: every downloaded model's material is swapped for a
// shared one that keeps only what the camera can actually see from up here: its colour map (and an
// emissive map for neon). Normal, occlusion, roughness and metalness maps, alpha tests and
// double-siding all go. Dozens of distinct shader programs collapse to a handful, and two-thirds of
// the texture uploads disappear. Materials that end up identical are shared outright.

type Source = Material & {
  map?: Texture | null
  emissiveMap?: Texture | null
  color?: Color
  emissive?: Color
  emissiveIntensity?: number
  roughness?: number
  metalness?: number
  transparent?: boolean
  vertexColors?: boolean
  opacity?: number
}

const shared = new Map<string, MeshStandardMaterial>()
const swapped = new WeakMap<Material, MeshStandardMaterial>()

const round = (value: number | undefined, fallback: number): number => Math.round((value ?? fallback) * 10) / 10

export function canonical(material: Material): MeshStandardMaterial {
  const hit = swapped.get(material)
  if (hit) return hit
  const m = material as Source
  const glows = Boolean(m.emissiveMap) || (m.emissive ? m.emissive.getHex() !== 0 && (m.emissiveIntensity ?? 1) > 0 : false)
  const glass = Boolean(m.transparent) && (m.opacity ?? 1) < 0.9
  const key = [
    m.map?.uuid ?? 'none',
    m.color?.getHexString() ?? 'ffffff',
    round(m.roughness, 0.8),
    round(m.metalness, 0),
    glows ? `${m.emissiveMap?.uuid ?? ''}:${m.emissive?.getHexString() ?? ''}` : '',
    glass ? `glass${round(m.opacity, 1)}` : '',
    m.vertexColors ? 'vc' : '',
  ].join('|')
  let out = shared.get(key)
  if (!out) {
    out = new MeshStandardMaterial({
      map: m.map ?? null,
      color: m.color ? m.color.clone() : new Color('#ffffff'),
      roughness: round(m.roughness, 0.8),
      metalness: round(m.metalness, 0),
      vertexColors: Boolean(m.vertexColors),
    })
    if (glows) {
      out.emissive = m.emissive ? m.emissive.clone() : new Color('#ffffff')
      out.emissiveMap = m.emissiveMap ?? null
      out.emissiveIntensity = m.emissiveIntensity ?? 1
    }
    if (glass) {
      out.transparent = true
      out.opacity = m.opacity ?? 1
      out.depthWrite = false
    }
    shared.set(key, out)
  }
  swapped.set(material, out)
  return out
}

/** Swap every mesh material in a loaded scene for its canonical twin, once per scene. */
const done = new WeakSet<object>()
export function canonicalise(scene: { traverse: (fn: (o: unknown) => void) => void }): void {
  if (done.has(scene)) return
  done.add(scene)
  scene.traverse((o) => {
    const mesh = o as { isMesh?: boolean; material?: Material | Material[] }
    if (!mesh.isMesh || !mesh.material) return
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(canonical) : canonical(mesh.material)
  })
}
