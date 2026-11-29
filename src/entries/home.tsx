import { mount } from '../app/mount.tsx'
import { TourismLayout } from '../pages/TourismLayout.tsx'
import { HomePage } from '../pages/HomePage.tsx'
import '../styles/fonts.ts'

mount(
  <TourismLayout>
    <HomePage />
  </TourismLayout>,
)
