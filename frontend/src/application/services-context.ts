import { createContext, useContext } from 'react'
import type {
  ArtistRepository,
  AuthRepository,
  BillingRepository,
  PlaylistRepository,
  StudioRepository,
  SystemRepository,
  TokenStorage,
  TrackRepository,
} from './ports'

export interface Services {
  auth: AuthRepository
  artist: ArtistRepository
  studio: StudioRepository
  tracks: TrackRepository
  playlists: PlaylistRepository
  system: SystemRepository
  billing: BillingRepository
  tokens: TokenStorage
}

export const ServicesContext = createContext<Services | null>(null)

export function useServices(): Services {
  const ctx = useContext(ServicesContext)
  if (!ctx) throw new Error('useServices must be used within <ServicesProvider>')
  return ctx
}
