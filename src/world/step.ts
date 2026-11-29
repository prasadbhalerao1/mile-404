/** The physics world's fixed step (60 Hz). Kept apart from Rapier so importing it costs nothing. */
export const STEP = 1 / 60

/** Yaw of a body whose only rotation is about y. */
export const yawOf = (q: { y: number; w: number }): number => 2 * Math.atan2(q.y, q.w)
