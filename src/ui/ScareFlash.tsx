import { useEffect, useState } from 'react'
import { scareFlash } from '../world/haunt/scares.ts'
import './scareFlash.css'

/** The crossroads blackout: everything but the help bar, HUD and captions goes black. */
export function ScareFlash() {
  const [dark, setDark] = useState(false)
  useEffect(() => scareFlash.onDark(setDark), [])
  return <div className={dark ? 'scare-dark scare-dark--on' : 'scare-dark'} aria-hidden="true" />
}
