import { lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthLayout } from '@/app/layouts/cms/auth-layout'
import { CmsLayout } from '@/app/layouts/cms/cms-layout'
import { AuthGuard } from '@/app/guards/auth-guard'
import { GuestGuard } from '@/app/guards/guest-guard'

const LoginPage = lazy(() => import('@/features/admin/auth/pages/login-page'))
const ProfilePage = lazy(() => import('@/features/admin/profile/pages/profile-page'))
const TenantsPage = lazy(() => import('@/features/admin/tenants/pages/tenants-page'))
const TenantDetailPage = lazy(() => import('@/features/admin/tenants/pages/tenant-detail-page'))
const AdminStoresPage = lazy(() => import('@/features/admin/stores/pages/admin-stores-page'))
const PlatformUsersPage = lazy(() => import('@/features/admin/users/pages/platform-users-page'))
const PlatformMarketplacesPage = lazy(() => import('@/features/admin/marketplaces/pages/platform-marketplaces-page'))
const CmsNotFoundPage = lazy(() => import('@/features/admin/shared/pages/not-found-page'))

export function CmsRoutes() {
  return (
    <Routes>
      <Route element={<GuestGuard />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>
      </Route>

      <Route element={<AuthGuard />}>
        <Route element={<CmsLayout />}>
          <Route index element={<Navigate to="/tenants" replace />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/tenants" element={<TenantsPage />} />
          <Route path="/tenants/:id" element={<TenantDetailPage />} />
          <Route path="/stores" element={<AdminStoresPage />} />
          <Route path="/admin-users" element={<PlatformUsersPage />} />
          <Route path="/tenant-users" element={<PlatformUsersPage />} />
          <Route path="/marketplaces" element={<PlatformMarketplacesPage />} />
          <Route path="*" element={<CmsNotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
