import type { Material } from 'three'
import type { KitMaterial } from './architecture/kit.ts'

/** The town's shared kit materials, for the few set pieces that switch one (the motel's neon). */
export const townMaterials: { current: Record<KitMaterial, Material> | null } = { current: null }
