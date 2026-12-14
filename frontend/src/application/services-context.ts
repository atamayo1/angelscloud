import { createContext, useContext } from 'react'
import type {
  AuthRepository,
  StudioRepository,
  SystemRepository,
  TokenStorage,
  TrackRepository,
} from './ports'

export interface Services {
  auth: AuthRepository
  studio: StudioRepository
  tracks: TrackRepository
  system: SystemRepository
  tokens: TokenStorage
}

export const ServicesContext = createContext<Services | null>(null)

export function useServices(): Services {
  const ctx = useContext(ServicesContext)
  if (!ctx) throw new Error('useServices must be used within <ServicesProvider>')
  return ctx
}
