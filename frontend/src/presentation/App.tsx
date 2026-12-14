import { Route, Routes } from 'react-router-dom'
import { Layout } from '@/presentation/components/layout'
import { ProtectedRoute } from '@/presentation/components/protected-route'
import { ArtistPage } from '@/presentation/pages/Artist'
import { CreditsPage } from '@/presentation/pages/Credits'
import { HomePage } from '@/presentation/pages/Home'
import { JobDetailPage } from '@/presentation/pages/JobDetail'
import { LibraryPage } from '@/presentation/pages/Library'
import { DmcaPage, PrivacyPage, TermsPage } from '@/presentation/pages/Legal'
import { LoginPage } from '@/presentation/pages/Login'
import { NotFoundPage } from '@/presentation/pages/NotFound'
import { RegisterPage } from '@/presentation/pages/Register'
import { StudioPage } from '@/presentation/pages/Studio'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="studio" element={<StudioPage />} />
          <Route path="studio/jobs/:id" element={<JobDetailPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="credits" element={<CreditsPage />} />
        </Route>
        <Route path="terminos" element={<TermsPage />} />
        <Route path="privacidad" element={<PrivacyPage />} />
        <Route path="dmca" element={<DmcaPage />} />
        <Route path="artist/:slug" element={<ArtistPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
