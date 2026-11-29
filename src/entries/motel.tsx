import { mount } from '../app/mount.tsx'
import { TourismLayout } from '../pages/TourismLayout.tsx'
import { MotelPage } from '../pages/pages.tsx'

mount(
  <TourismLayout>
    <MotelPage />
  </TourismLayout>,
)
