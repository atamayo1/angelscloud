import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from '@/presentation/components/layout'
import { ProtectedRoute } from '@/presentation/components/protected-route'
import { HomePage } from '@/presentation/pages/Home'
import { NotFoundPage } from '@/presentation/pages/NotFound'

// Code-splitting por ruta: la home carga al instante; el resto, bajo demanda.
const ArtistPage = lazy(() =>
  import('@/presentation/pages/Artist').then((m) => ({ default: m.ArtistPage })),
)
const CreditsPage = lazy(() =>
  import('@/presentation/pages/Credits').then((m) => ({ default: m.CreditsPage })),
)
const JobDetailPage = lazy(() =>
  import('@/presentation/pages/JobDetail').then((m) => ({ default: m.JobDetailPage })),
)
const LibraryPage = lazy(() =>
  import('@/presentation/pages/Library').then((m) => ({ default: m.LibraryPage })),
)
const TermsPage = lazy(() =>
  import('@/presentation/pages/Legal').then((m) => ({ default: m.TermsPage })),
)
const PrivacyPage = lazy(() =>
  import('@/presentation/pages/Legal').then((m) => ({ default: m.PrivacyPage })),
)
const DmcaPage = lazy(() =>
  import('@/presentation/pages/Legal').then((m) => ({ default: m.DmcaPage })),
)
const DiscoverPage = lazy(() =>
  import('@/presentation/pages/Discover').then((m) => ({ default: m.DiscoverPage })),
)
const PlaylistDetailPage = lazy(() =>
  import('@/presentation/pages/PlaylistDetail').then((m) => ({
    default: m.PlaylistDetailPage,
  })),
)
const PlaylistsPage = lazy(() =>
  import('@/presentation/pages/Playlists').then((m) => ({ default: m.PlaylistsPage })),
)
const SearchPage = lazy(() =>
  import('@/presentation/pages/Search').then((m) => ({ default: m.SearchPage })),
)
const TrackDetailPage = lazy(() =>
  import('@/presentation/pages/TrackDetail').then((m) => ({
    default: m.TrackDetailPage,
  })),
)
const LoginPage = lazy(() =>
  import('@/presentation/pages/Login').then((m) => ({ default: m.LoginPage })),
)
const RegisterPage = lazy(() =>
  import('@/presentation/pages/Register').then((m) => ({ default: m.RegisterPage })),
)
const StudioPage = lazy(() =>
  import('@/presentation/pages/Studio').then((m) => ({ default: m.StudioPage })),
)

export default function App() {
  return (
      <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="discover" element={<DiscoverPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="tracks/:id" element={<TrackDetailPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="studio" element={<StudioPage />} />
          <Route path="studio/jobs/:id" element={<JobDetailPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="playlists" element={<PlaylistsPage />} />
          <Route path="credits" element={<CreditsPage />} />
        </Route>
        <Route path="playlists/:id" element={<PlaylistDetailPage />} />
        <Route path="terminos" element={<TermsPage />} />
        <Route path="privacidad" element={<PrivacyPage />} />
        <Route path="dmca" element={<DmcaPage />} />
        <Route path="artist/:slug" element={<ArtistPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      </Routes>
  )
}
