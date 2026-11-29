import { useEffect, useState } from 'react'
import { voice } from '../audio/voice.ts'
import './captions.css'

/** Every spoken line, on screen, above everything else: the intro, the HUD and story moments. */
export function Captions() {
  const [caption, setCaption] = useState<string | null>(null)
  useEffect(() => voice.onCaption(setCaption), [])
  return (
    <p className="captions" aria-live="polite">
      {caption}
    </p>
  )
}
