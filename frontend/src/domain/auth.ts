export interface AuthUser {
  id: number
  username: string
  email: string
  credits: number
}

export interface LoginCredentials {
  username: string
  password: string
}

export interface RegisterData {
  username: string
  email: string
  password: string
}

export interface TokenPair {
  access: string
  refresh: string
}
