// Which buildings are scanned or modelled assets rather than kit geometry (docs/ASSET_CREDITS.md).
// The kit still supplies their colliders, signs and porch lights; only the shapes are swapped.

export interface BuildingModel {
  /** public/assets/models/<id>.glb */
  readonly id: string
  /** The 404's version, where the ruined town has its own wreck of the building. */
  readonly ruined?: string
  /** Extra turn (radians) for models whose front is not their +z side. */
  readonly yaw?: number
  /** Mirror along the street, so a repeated model does not read as a copy. */
  readonly mirror?: boolean
}

export const BUILDING_MODELS: Record<string, BuildingModel> = {
  diner: { id: 'b_diner', ruined: 'b_diner_exterior', yaw: Math.PI / 2 },
  // Main Street: brick storefronts in 1961; open, gutted, graffitied shells in the 404.
  bank: { id: 'b_brick_shop', ruined: 'b_two_storey' },
  bureau: { id: 'b_brick_shop', mirror: true },
  barber: { id: 'b_brick_shop' },
  general: { id: 'b_brick_shop', ruined: 'b_two_storey', mirror: true },
  postoffice: { id: 'b_brick_shop' },
  radio: { id: 'b_brick_shop', ruined: 'b_two_storey', mirror: true },
  gas: { id: 'b_gas' },
  drugstore: { id: 'b_brick_shop', mirror: true },
  laundromat: { id: 'b_brick_shop', ruined: 'b_two_storey' },
  'motel-office': { id: 'b_motel_office' },
  // The rooms: the same motel turned side-on, so office and rooms read as one place. The rooms'
  // glow, doors and curtains (world/welcome/Motel.tsx) sit on its face.
  motel: { id: 'b_motel_office', yaw: Math.PI / 2 },
  feedstore: { id: 'b_barn' },
  garage: { id: 'b_garage' },
  house1: { id: 'b_house', ruined: 'abandoned_house' },
  house2: { id: 'b_house', ruined: 'abandoned_house', mirror: true },
  house3: { id: 'b_house', ruined: 'abandoned_house' },
}

export const WATER_TOWER_MODEL = 'water_tower'
