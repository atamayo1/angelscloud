import type {
  AuthUser,
  LoginCredentials,
  RegisterData,
  TokenPair,
} from '@/domain/auth'
import type { ArtistProfile, PublicArtist } from '@/domain/artist'
import type { CheckoutSession, CreditPack } from '@/domain/billing'
import type { StudioJob, StudioKind } from '@/domain/studio'
import type { HealthInfo } from '@/domain/system'
import type {
  NewPlaylist,
  Playlist,
  PlaylistDetail,
} from '@/domain/playlist'
import type { DiscoveryQuery, Track, TrackQuery } from '@/domain/track'

export interface TokenStorage {
  getAccess(): string | null
  getRefresh(): string | null
  set(access: string, refresh?: string): void
  clear(): void
}

export interface AuthRepository {
  login(credentials: LoginCredentials): Promise<TokenPair>
  register(data: RegisterData): Promise<void>
  me(): Promise<AuthUser>
}

export interface StudioRepository {
  listJobs(): Promise<StudioJob[]>
  getJob(id: number | string): Promise<StudioJob>
  createJob(file: File, kind: StudioKind): Promise<StudioJob>
}

export interface TrackRepository {
  explore(query: DiscoveryQuery, signal: AbortSignal): Promise<Track[]>
  list(query?: TrackQuery): Promise<Track[]>
  get(id: number): Promise<Track>
  setPublished(id: number, isPublic: boolean): Promise<Track>
  toggleLike(id: number): Promise<{ liked: boolean; likesCount: number }>
  registerPlay(id: number): Promise<number>
  liked(): Promise<Track[]>
  recent(): Promise<Track[]>
}

export interface PlaylistRepository {
  list(): Promise<Playlist[]>
  create(data: NewPlaylist): Promise<Playlist>
  get(id: number): Promise<PlaylistDetail>
  addTrack(playlistId: number, trackId: number): Promise<PlaylistDetail>
  removeTrack(playlistId: number, trackId: number): Promise<void>
}

export interface ArtistRepository {
  me(): Promise<ArtistProfile>
  updateMe(data: { name?: string; bio?: string }): Promise<ArtistProfile>
  getPublic(slug: string): Promise<PublicArtist>
  listPublic(q?: string): Promise<ArtistProfile[]>
}

export interface SystemRepository {
  health(): Promise<HealthInfo>
}

export interface BillingRepository {
  listPacks(): Promise<CreditPack[]>
  checkout(packCode: string): Promise<CheckoutSession>
  confirmSandbox(paymentId: number): Promise<number>
}
