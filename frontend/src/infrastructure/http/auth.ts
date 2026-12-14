import type { AuthRepository, TokenStorage } from '@/application/ports'
import type {
  AuthUser,
  LoginCredentials,
  RegisterData,
  TokenPair,
} from '@/domain/auth'
import type { HttpClient } from './client'
import { toAppError } from './errors'

export function createAuthApi(
  http: HttpClient,
  tokens: TokenStorage,
): AuthRepository {
  return {
    async login(credentials: LoginCredentials) {
      try {
        const { data } = await http.post<TokenPair>(
          '/api/auth/token/',
          credentials,
        )
        tokens.set(data.access, data.refresh)
        return data
      } catch (error) {
        throw toAppError(error, 'Credenciales inválidas.')
      }
    },

    async register(payload: RegisterData) {
      try {
        await http.post('/api/auth/register/', payload)
      } catch (error) {
        throw toAppError(error, 'No se pudo crear la cuenta.')
      }
    },

    async me() {
      try {
        const { data } = await http.get<AuthUser>('/api/auth/me/')
        return data
      } catch (error) {
        throw toAppError(error, 'No se pudo cargar el perfil.')
      }
    },
  }
}
