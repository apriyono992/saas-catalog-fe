function normalizeUrl(value: string | undefined): string {
  return (value ?? '').trim().replace(/\/+$/, '')
}

export const cmsEnv = {
  apiBaseUrl: normalizeUrl(import.meta.env.VITE_API_BASE_URL),
  publicBaseDomain: (import.meta.env.VITE_PUBLIC_BASE_DOMAIN ?? '').trim().toLowerCase(),
} as const
