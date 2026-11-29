import { mount } from '../app/mount.tsx'
import { TourismLayout } from '../pages/TourismLayout.tsx'
import { MapPage } from '../pages/pages.tsx'

mount(
  <TourismLayout>
    <MapPage />
  </TourismLayout>,
)
