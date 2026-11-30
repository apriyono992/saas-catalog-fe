import { cmsClient } from '@/services/http/cms-client'
import type { AuthTokens, LoginDto } from '@/types/api/auth.types'

export function login(dto: LoginDto) {
  return cmsClient.post<AuthTokens>('/tenant/auth/login', dto).then((res) => res.data)
}

export function logout(refreshToken: string) {
  return cmsClient.post('/tenant/auth/logout', { refreshToken })
}
