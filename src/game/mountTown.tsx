import { mount } from '../app/mount.tsx'
import type { PlaceId } from '../world/town.ts'
import { signFontsReady } from '../styles/fonts.ts'
import { whenEngaged } from '../app/whenEngaged.ts'

/** Real pages are the same haunted town; the homepage arrives by the town's own closed exit. */
export function mountTown(startAt?: PlaceId): void {
  void Promise.all([whenEngaged(), signFontsReady().catch(() => undefined)])
    .then(() => import('./GameStage.tsx'))
    .then(({ GameStage }) => mount(<GameStage roadName="MILE 404" startAt={startAt} />))
}
