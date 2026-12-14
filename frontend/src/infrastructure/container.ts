import type { Services } from '@/application/services-context'
import { createArtistApi } from './http/artists'
import { createAuthApi } from './http/auth'
import { createBillingApi } from './http/billing'
import { createHttpClient } from './http/client'
import { createStudioApi } from './http/studio'
import { createSystemApi } from './http/system'
import { createPlaylistApi } from './http/playlists'
import { createTrackApi } from './http/tracks'
import { localTokenStorage } from './storage/tokens'

const http = createHttpClient(localTokenStorage)

export const services: Services = {
  tokens: localTokenStorage,
  auth: createAuthApi(http, localTokenStorage),
  artist: createArtistApi(http),
  studio: createStudioApi(http),
  tracks: createTrackApi(http),
  playlists: createPlaylistApi(http),
  system: createSystemApi(http),
  billing: createBillingApi(http),
}
