import { Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/layout'
import { ArtistPage } from '@/pages/Artist'
import { HomePage } from '@/pages/Home'
import { JobDetailPage } from '@/pages/JobDetail'
import { LibraryPage } from '@/pages/Library'
import { LoginPage } from '@/pages/Login'
import { NotFoundPage } from '@/pages/NotFound'
import { RegisterPage } from '@/pages/Register'
import { StudioPage } from '@/pages/Studio'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="studio" element={<StudioPage />} />
        <Route path="studio/jobs/:id" element={<JobDetailPage />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="artist/:slug" element={<ArtistPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
