import { cmsClient } from '@/services/http/cms-client'
import type { TenantPermission, TenantRole } from '@/lib/rbac'
import type { AuthTokens } from '@/types/api/auth.types'
import type { SubdomainAvailability, TenantProvisioningJob } from '@/types/api/platform.types'

export interface TenantMembershipSummary {
  membershipId?: string
  tenantId: string
  tenantName?: string
  name?: string
  tenantStatus?: 'active' | 'suspended'
  status?: 'active' | 'suspended'
  role: TenantRole
  permissions: readonly TenantPermission[]
}

export interface TenantUserProfile {
  id: string
  email: string
  name: string
  isActive: boolean
  createdAt: string
  memberships: TenantMembershipSummary[]
}

export interface TenantStoreItem {
  id: string
  tenantId: string
  name: string
  status: 'active' | 'suspended'
  createdAt: string
  updatedAt: string
  domains: Array<{
    id: string
    hostname: string
    isPrimary: boolean
    verifiedAt: string | null
  }>
}

export interface TenantMemberItem {
  id: string
  tenantUserId: string
  email: string
  name: string
  isActive: boolean
  role: TenantRole
  joinedAt: string
}

export interface TenantInvitationItem {
  id: string
  email: string
  role: TenantRole
  status: 'pending' | 'accepted' | 'revoked'
  expiresAt: string
  acceptedAt: string | null
  createdAt: string
  inviteUrl?: string
}

export interface InviteInfo {
  email: string
  role: TenantRole
  tenantId: string
  tenantName: string
  hasExistingAccount: boolean
  expiresAt: string
}

export function registerTenantUser(dto: { email: string; name: string; password: string }) {
  return cmsClient
    .post<AuthTokens & { user: { id: string; email: string; name: string } }>('/tenant/auth/register', dto)
    .then((res) => res.data)
}

export function loginTenantUser(dto: { email: string; password: string }) {
  return cmsClient.post<AuthTokens>('/tenant/auth/login', dto).then((res) => res.data)
}

export function logoutTenantUser(refreshToken: string) {
  return cmsClient.post('/tenant/auth/logout', { refreshToken })
}

export function getInviteInfo(token: string) {
  return cmsClient
    .get<InviteInfo>('/tenant/auth/invite-info', { params: { token } })
    .then((res) => res.data)
}

export function acceptInvite(dto: { token: string; name?: string; password?: string }) {
  return cmsClient
    .post<AuthTokens & { tenantId: string; role: TenantRole }>('/tenant/auth/accept-invite', dto)
    .then((res) => res.data)
}

export function acceptInviteAuthenticated(token: string) {
  return cmsClient
    .post<AuthTokens & { tenantId: string; role: TenantRole }>('/tenant/auth/accept-invite-authenticated', { token })
    .then((res) => res.data)
}

export function getTenantProfile() {
  return cmsClient.get<TenantUserProfile>('/tenant/profile').then((res) => res.data)
}

export function listMyTenants() {
  return cmsClient.get<TenantMembershipSummary[]>('/tenant/tenants').then((res) => res.data)
}

export function createOwnTenant(dto: { name: string; storeName: string; subdomain: string }) {
  return cmsClient.post<TenantProvisioningJob>('/tenant/tenants', dto).then((res) => res.data)
}

export function listTenantStores() {
  return cmsClient.get<TenantStoreItem[]>('/tenant/stores').then((res) => res.data)
}

export function checkStoreSubdomain(subdomain: string) {
  return cmsClient
    .get<SubdomainAvailability>('/tenant/stores/check-subdomain', { params: { subdomain } })
    .then((res) => res.data)
}

export function createStoreInTenant(dto: { name: string; subdomain: string }) {
  return cmsClient.post<TenantProvisioningJob>('/tenant/stores', dto).then((res) => res.data)
}

export function getStoreProvisioningJob(jobId: string) {
  return cmsClient.get<TenantProvisioningJob>(`/tenant/stores/jobs/${jobId}`).then((res) => res.data)
}

export function updateTenantStore(storeId: string, dto: { name?: string; status?: 'active' | 'suspended' }) {
  return cmsClient.patch<TenantStoreItem>(`/tenant/stores/${storeId}`, dto).then((res) => res.data)
}

export function listTenantMembers() {
  return cmsClient.get<TenantMemberItem[]>('/tenant/members').then((res) => res.data)
}

export function updateTenantMemberRole(memberId: string, role: TenantRole) {
  return cmsClient.patch(`/tenant/members/${memberId}/role`, { role }).then((res) => res.data)
}

export function removeTenantMember(memberId: string) {
  return cmsClient.delete(`/tenant/members/${memberId}`)
}

export function listTenantInvitations() {
  return cmsClient.get<TenantInvitationItem[]>('/tenant/invitations').then((res) => res.data)
}

export function createTenantInvitation(dto: { email: string; role: TenantRole }) {
  return cmsClient.post<TenantInvitationItem>('/tenant/invitations', dto).then((res) => res.data)
}

export function resendTenantInvitation(id: string) {
  return cmsClient.post<TenantInvitationItem>(`/tenant/invitations/${id}/resend`).then((res) => res.data)
}

export function revokeTenantInvitation(id: string) {
  return cmsClient.delete(`/tenant/invitations/${id}`)
}
