import { useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { Mesh, MeshStandardMaterial, type Object3D } from 'three'

export const CAR_MODEL = '/assets/models/hero_car.glb'

/**
 * The 1953 Cadillac 75 (ROH3D, CC BY). Its one material shipped as alpha-blended, which let the
 * cabin draw through the bodywork; this copy is drawn opaque, with the glass cut out by alpha.
 */
export function useOpaqueCar(): Object3D {
  const { scene } = useGLTF(CAR_MODEL)
  return useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((node) => {
      if (node instanceof Mesh && node.material instanceof MeshStandardMaterial) {
        const material = node.material.clone()
        material.transparent = false
        material.alphaTest = 0.5
        material.depthWrite = true
        node.material = material
      }
    })
    return copy
  }, [scene])
}
