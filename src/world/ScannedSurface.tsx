import { useSurface, type SurfaceId } from './materials.ts'
import type { Rect } from './town.ts'

export function ScannedSurface({ rect, surface, y, tint, scale = 4 }: {
  rect: Rect
  surface: SurfaceId
  y: number
  tint?: string
  scale?: number
}) {
  const w = rect.x1 - rect.x0
  const d = rect.z1 - rect.z0
  const maps = useSurface(surface, w / scale, d / scale)
  return (
    <mesh position={[(rect.x0 + rect.x1) / 2, y, (rect.z0 + rect.z1) / 2]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial {...maps} color={tint ?? '#ffffff'} />
    </mesh>
  )
}
