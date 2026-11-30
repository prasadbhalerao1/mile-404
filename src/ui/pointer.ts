/** True on phones and tablets, where the primary pointer is a finger. */
export const isTouch = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse), (hover: none)').matches
