import { Composition } from 'remotion'
import { DURATION, FPS, TitleSequence } from './TitleSequence.tsx'
import { TRAILER_FPS, TRAILER_FRAMES, Trailer } from './Trailer.tsx'

/** Remotion Studio and render entry: the homepage's opening film and the 60-second trailer. */
export function Root() {
  return (
    <>
      <Composition id="TitleSequence" component={TitleSequence} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
      <Composition id="Trailer" component={Trailer} durationInFrames={TRAILER_FRAMES} fps={TRAILER_FPS} width={1920} height={1080} />
    </>
  )
}
