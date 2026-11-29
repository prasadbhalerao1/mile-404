import { Clone, useGLTF } from '@react-three/drei'
import { useMemo } from 'react'
import { Box3, Vector3, type Object3D } from 'three'
import { BUILDING_MODELS, WATER_TOWER_MODEL } from './architecture/models.ts'
import { BUILDINGS, WATER_TOWER, type Building } from './town.ts'

// The town's buildings as real models, each fitted into its footprint from town.ts and turned to
// face its street. Colliders, signs and porch lights still come from the kit (architecture/).

const url = (id: string): string => `/assets/models/${id}.glb`
const FACING: Record<Building['faces'], number> = { east: Math.PI / 2, west: -Math.PI / 2, north: 0, south: Math.PI }

/** Model-space bounds, measured once per model. */
const bounds = new Map<Object3D, Box3>()
function measure(scene: Object3D): Box3 {
  let box = bounds.get(scene)
  if (!box) {
    scene.updateMatrixWorld(true)
    box = new Box3().setFromObject(scene)
    bounds.set(scene, box)
  }
  return box
}

function Fitted({ building, id, yaw = 0, mirror = false }: { building: Building; id: string; yaw?: number; mirror?: boolean }) {
  const { scene } = useGLTF(url(id))
  const fit = useMemo(() => {
    const box = measure(scene)
    const size = box.getSize(new Vector3())
    const centre = box.getCenter(new Vector3())
    // The model's front is its +z, turned by `yaw`; a quarter turn swaps which of its axes runs
    // along the street and which runs back from it.
    const swapped = Math.abs(Math.sin(yaw)) > 0.5
    const modelAlong = swapped ? size.z : size.x
    const modelDepth = swapped ? size.x : size.z
    const facesX = building.faces === 'east' || building.faces === 'west'
    const street = facesX ? building.z1 - building.z0 : building.x1 - building.x0
    const depth = facesX ? building.x1 - building.x0 : building.z1 - building.z0
    // Fill the frontage; let depth and height stretch a little (never more than half again) so a
    // borrowed model still reads as this building, not a toy of it.
    const along = street / modelAlong
    const base = Math.min(along, depth / modelDepth)
    const sa = Math.min(along, base * 1.5)
    const sd = Math.min(depth / modelDepth, base * 1.5)
    const sy = Math.min(Math.max((building.height * 1.25) / size.y, base * 0.75), base * 1.5)
    const scale = (swapped ? [sd, sy, sa] : [sa, sy, sd]) as [number, number, number]
    return { scale, centre, floor: box.min.y, back: (depth - modelDepth * sd) / 2 }
  }, [scene, building, yaw])
  const cx = (building.x0 + building.x1) / 2
  const cz = (building.z0 + building.z1) / 2
  return (
    <group position={[cx, 0, cz]} rotation-y={FACING[building.faces]}>
      {/* Pushed forward to the frontage, so a shallow model stands at the street, not mid-lot. */}
      <group position-z={fit.back} rotation-y={yaw} scale={[fit.scale[0] * (mirror ? -1 : 1), fit.scale[1], fit.scale[2]]}>
        <Clone object={scene} position={[-fit.centre.x, -fit.floor, -fit.centre.z]} castShadow receiveShadow />
      </group>
    </group>
  )
}

function WaterTower() {
  const { scene } = useGLTF(url(WATER_TOWER_MODEL))
  const { scale, centre, floor } = useMemo(() => {
    const box = measure(scene)
    const size = box.getSize(new Vector3())
    // The kit's tower stood 19 m to the top of its tank; the 404's painted sign hangs there.
    return { scale: 19 / size.y, centre: box.getCenter(new Vector3()), floor: box.min.y }
  }, [scene])
  return (
    <group position={[WATER_TOWER.x, 0, WATER_TOWER.z]} scale={scale}>
      <Clone object={scene} position={[-centre.x, -floor, -centre.z]} castShadow receiveShadow />
    </group>
  )
}

export function BuildingModels({ ruined = false }: { ruined?: boolean }) {
  return (
    <group>
      {BUILDINGS.map((building) => {
        const model = BUILDING_MODELS[building.id]
        if (!model) return null
        return <Fitted key={building.id} building={building} id={(ruined && model.ruined) || model.id} yaw={model.yaw} mirror={model.mirror} />
      })}
      <WaterTower />
    </group>
  )
}
