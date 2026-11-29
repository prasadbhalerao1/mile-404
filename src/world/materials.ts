import { useTexture } from '@react-three/drei'
import { useMemo } from 'react'
import { RepeatWrapping, SRGBColorSpace, type Texture } from 'three'

export type SurfaceId =
  | 'asphalt_02'
  | 'concrete_floor_worn_001'
  | 'aerial_grass_rock'
  | 'white_stucco'
  | 'red_brick'
  | 'corrugated_iron'
  | 'weathered_brown_planks'
  | 'floor_tiles_06'

export interface SurfaceMaps {
  map: Texture
  normalMap: Texture
  /** Poly Haven "arm" packs AO (R), roughness (G), metalness (B): the layout three.js expects. */
  aoMap: Texture
  roughnessMap: Texture
  metalnessMap: Texture
}

const path = (id: SurfaceId, map: string): string => `/assets/textures/${id}/${map}.webp`

/** Scanned PBR surface, tiled `repeat` times. Clones textures so each surface keeps its own tiling. */
export function useSurface(id: SurfaceId, repeatX: number, repeatY = repeatX): SurfaceMaps {
  const [diff, nor, arm] = useTexture([path(id, 'diff'), path(id, 'nor'), path(id, 'arm')])
  return useMemo(() => {
    const tile = (texture: Texture, color = false): Texture => {
      const copy = texture.clone()
      copy.wrapS = copy.wrapT = RepeatWrapping
      copy.repeat.set(repeatX, repeatY)
      copy.anisotropy = 8
      if (color) copy.colorSpace = SRGBColorSpace
      copy.needsUpdate = true
      return copy
    }
    const packed = tile(arm!)
    return { map: tile(diff!, true), normalMap: tile(nor!), aoMap: packed, roughnessMap: packed, metalnessMap: packed }
  }, [diff, nor, arm, repeatX, repeatY])
}
