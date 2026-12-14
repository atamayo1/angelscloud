import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import type { TokenStorage } from '@/application/ports'

export const API_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean }

export function createHttpClient(tokens: TokenStorage) {
  const client = axios.create({
    baseURL: API_URL,
    headers: { 'Content-Type': 'application/json' },
  })

  client.interceptors.request.use((config) => {
    const token = tokens.getAccess()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })

  let refreshing: Promise<string> | null = null

  async function refresh(): Promise<string> {
    const refreshToken = tokens.getRefresh()
    if (!refreshToken) throw new Error('No refresh token')
    const { data } = await axios.post<{ access: string }>(
      `${API_URL}/api/auth/token/refresh/`,
      { refresh: refreshToken },
    )
    tokens.set(data.access)
    return data.access
  }

  client.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const original = error.config as RetriableConfig | undefined
      const url = original?.url ?? ''
      const isTokenCall =
        url.includes('/api/auth/token') || url.includes('/api/auth/register')

      if (
        error.response?.status === 401 &&
        original &&
        !original._retry &&
        !isTokenCall
      ) {
        original._retry = true
        try {
          refreshing = refreshing ?? refresh()
          const access = await refreshing
          refreshing = null
          original.headers.Authorization = `Bearer ${access}`
          return client(original)
        } catch (refreshError) {
          refreshing = null
          tokens.clear()
          window.dispatchEvent(new Event('auth:logout'))
          return Promise.reject(refreshError)
        }
      }

      return Promise.reject(error)
    },
  )

  return client
}

export type HttpClient = ReturnType<typeof createHttpClient>
