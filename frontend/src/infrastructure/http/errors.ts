import axios from 'axios'
import { AppError } from '@/application/errors'

export function toAppError(error: unknown, fallback: string): AppError {
  if (error instanceof AppError) return error

  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { detail?: string; [key: string]: unknown }
      | undefined
    if (data?.detail) return new AppError(data.detail)
    if (data && typeof data === 'object') {
      const first = Object.values(data)[0]
      if (Array.isArray(first) && typeof first[0] === 'string') {
        return new AppError(first[0])
      }
      if (typeof first === 'string') return new AppError(first)
    }
    if (!error.response) {
      return new AppError('No se pudo conectar con el servidor.')
    }
  }

  return new AppError(fallback)
}
