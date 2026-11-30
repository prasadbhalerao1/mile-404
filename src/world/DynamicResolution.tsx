import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { quality } from './quality.ts'

// The last line under the quality tiers: when even the low tier can't hold 60 frames a second
// (an old phone, a busy laptop), the render resolution steps down, the way consoles do it, until it
// can. It climbs back once frames are smooth again. Softer for a while beats stuttering.

const FLOOR = 0.6
const STEP = 0.85
const POOR_FPS = 50
const GOOD_FPS = 58
/** Seconds of frames judged at a time, and the wait after each change before judging again. */
const WINDOW = 2
const RECOVER = 8

export function DynamicResolution() {
  const setDpr = useThree((state) => state.setDpr)
  const state = useRef({ frames: 0, time: 0, scale: 1, smooth: 0, settle: 0 })

  useFrame((_, delta) => {
    const s = state.current
    // Hitches and hidden tabs are not measurements; nor is anything but the low tier.
    if (delta > 0.25 || quality.hold || quality.tier !== 'low') {
      s.frames = 0
      s.time = 0
      return
    }
    if (s.settle > 0) {
      s.settle -= delta
      return
    }
    s.frames++
    s.time += delta
    if (s.time < WINDOW) return
    const fps = s.frames / s.time
    s.frames = 0
    s.time = 0
    const base = Math.min(window.devicePixelRatio || 1, quality.profile.dpr)
    if (fps < POOR_FPS && s.scale > FLOOR) {
      s.scale = Math.max(FLOOR, s.scale * STEP)
      s.smooth = 0
      s.settle = 1
      setDpr(base * s.scale)
    } else if (fps > GOOD_FPS && s.scale < 1) {
      s.smooth += WINDOW
      if (s.smooth >= RECOVER) {
        s.scale = Math.min(1, s.scale / STEP)
        s.smooth = 0
        s.settle = 1
        setDpr(base * s.scale)
      }
    } else {
      s.smooth = 0
    }
  })
  return null
}
