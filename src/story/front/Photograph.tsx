import { useEffect, useState } from 'react'
import { synth } from '../../audio/synth.ts'
import { show } from './show.ts'
import './photograph.css'

/**
 * The last image of the homepage story: a 1961 photograph of the grand opening. It is the frame the
 * canvas just drew (the crowd on Main Street, the visitor's car among them), printed in sepia.
 */
export function Photograph() {
  const [src] = useState(() => show.photo)
  // POP 1,215: the jingle's fourth note finally plays, 64 years late and a little flat.
  useEffect(() => {
    const timer = window.setTimeout(() => synth.fourthNote(), 600)
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <div className="photograph" role="img" aria-label="A 1961 photograph of Hollow Mile's grand opening. The crowd is smiling. In the front row is a black Cadillac.">
      <figure className="photograph__print">
        {src ? <img src={src} alt="" /> : <div className="photograph__blank" />}
        <figcaption>Hollow Mile · Grand Opening · 17 Nov 1961</figcaption>
      </figure>
    </div>
  )
}
