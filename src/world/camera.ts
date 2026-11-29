/** The driving camera: a fixed three-quarter view from behind and above the car, like a diorama. */
export const CAMERA_OFFSET = { x: 11, y: 21, z: -17 } as const

/** The driving camera looks at the car from this height. */
export const LOOK_HEIGHT = 0.8

/** Camera shake from impacts: set by the car, decays by itself. */
export const shake = { amount: 0 }
