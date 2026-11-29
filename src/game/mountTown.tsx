import { mount } from '../app/mount.tsx'
import type { Place } from '../story/story.ts'
import { signFontsReady } from '../styles/fonts.ts'
import { GameStage } from './GameStage.tsx'

/** Real pages are the same haunted town; the homepage arrives by the town's own closed exit. */
export function mountTown(startAt?: Place): void {
  void signFontsReady().finally(() => mount(<GameStage roadName="EXIT 404" startAt={startAt} />))
}
