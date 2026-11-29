import { mount } from '../app/mount.tsx'
import { TourismLayout } from '../pages/TourismLayout.tsx'
import { VisitorsPage } from '../pages/pages.tsx'

mount(
  <TourismLayout>
    <VisitorsPage />
  </TourismLayout>,
)
