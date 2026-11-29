import { mount } from '../app/mount.tsx'
import { TourismLayout } from '../pages/TourismLayout.tsx'
import { HomePage } from '../pages/pages.tsx'

mount(
  <TourismLayout>
    <HomePage />
  </TourismLayout>,
)
