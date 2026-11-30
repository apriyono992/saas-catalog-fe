import { lazy, Suspense } from 'react'
import { AppProviders } from '@/app/providers/app-providers'
import { FullscreenSpinner } from '@/components/common/fullscreen-spinner'
import { isApexLandingHost, storeEnv } from '@/config/env'
import { LandingPage } from '@/features/landing/pages/landing-page'

const StoreApp = lazy(() => import('@/app/store-app'))

function resolveIsLanding(): boolean {
  if (import.meta.env.DEV && storeEnv.devTenantHost) {
    return isApexLandingHost(storeEnv.devTenantHost)
  }
  return isApexLandingHost(window.location.hostname)
}

const showLanding = resolveIsLanding()

function App() {
  return (
    <AppProviders>
      {showLanding ? (
        <LandingPage />
      ) : (
        <Suspense fallback={<FullscreenSpinner />}>
          <StoreApp />
        </Suspense>
      )}
    </AppProviders>
  )
}

export default App
