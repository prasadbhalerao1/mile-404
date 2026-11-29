import { mount } from '../app/mount.tsx'
import { TourismLayout } from '../pages/TourismLayout.tsx'
import { DinerPage } from '../pages/pages.tsx'

mount(
  <TourismLayout>
    <DinerPage />
  </TourismLayout>,
)
