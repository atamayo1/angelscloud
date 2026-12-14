import axios from 'axios'

export const API_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
})

const TOKEN_KEY = 'angelscloud.access'
const REFRESH_KEY = 'angelscloud.refresh'

export function setTokens(access: string, refresh?: string) {
  localStorage.setItem(TOKEN_KEY, access)
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
}

export function clearTokens() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY)
}

api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export interface HealthResponse {
  status: string
  service: string
  version: string
}

export async function getHealth(): Promise<HealthResponse> {
  const { data } = await api.get<HealthResponse>('/api/health/')
  return data
}

export interface LoginPayload {
  username: string
  password: string
}

export interface TokenPair {
  access: string
  refresh: string
}

export async function login(payload: LoginPayload): Promise<TokenPair> {
  const { data } = await api.post<TokenPair>('/api/auth/token/', payload)
  setTokens(data.access, data.refresh)
  return data
}

export interface StudioJob {
  id: number
  kind: 'master' | 'stems' | 'metadata' | 'cover'
  status: 'queued' | 'running' | 'done' | 'failed'
  credits_cost: number
  error: string | null
  outputs: Record<string, string> | null
  created_at: string
}

export async function listStudioJobs(): Promise<StudioJob[]> {
  const { data } = await api.get<StudioJob[]>('/api/studio/jobs/')
  return data
}

export async function getStudioJob(id: number | string): Promise<StudioJob> {
  const { data } = await api.get<StudioJob>(`/api/studio/jobs/${id}/`)
  return data
}
