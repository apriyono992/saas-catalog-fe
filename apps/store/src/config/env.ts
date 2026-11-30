function normalizeUrl(value: string | undefined): string {
  return (value ?? '').trim().replace(/\/+$/, '')
}

export const storeEnv = {
  apiBaseUrl: normalizeUrl(import.meta.env.VITE_API_BASE_URL),
  publicBaseDomain: (import.meta.env.VITE_PUBLIC_BASE_DOMAIN ?? '').trim().toLowerCase(),
  tenantUrl: normalizeUrl(import.meta.env.VITE_TENANT_URL),
  devTenantHost: (import.meta.env.VITE_DEV_TENANT_HOST ?? '').trim().toLowerCase(),
} as const

export function isApexLandingHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase()
  const base = storeEnv.publicBaseDomain
  if (!base) return false
  return host === base || host === `www.${base}`
}
