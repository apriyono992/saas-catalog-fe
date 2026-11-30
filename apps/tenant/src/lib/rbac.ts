export type TenantRole = 'owner' | 'admin' | 'editor' | 'viewer'

export type TenantPermission =
  | 'stores:read'
  | 'stores:write'
  | 'users:read'
  | 'users:invite'
  | 'users:manage'
  | 'products:read'
  | 'products:write'
  | 'categories:read'
  | 'categories:write'
  | 'settings:read'
  | 'settings:write'
  | 'analytics:read'
  | 'logs:read'

export const TENANT_ROLE_PERMISSIONS: Record<TenantRole, readonly TenantPermission[]> = {
  owner: [
    'stores:read',
    'stores:write',
    'users:read',
    'users:invite',
    'users:manage',
    'products:read',
    'products:write',
    'categories:read',
    'categories:write',
    'settings:read',
    'settings:write',
    'analytics:read',
    'logs:read',
  ],
  admin: [
    'stores:read',
    'stores:write',
    'users:read',
    'users:invite',
    'products:read',
    'products:write',
    'categories:read',
    'categories:write',
    'settings:read',
    'settings:write',
    'analytics:read',
    'logs:read',
  ],
  editor: [
    'stores:read',
    'products:read',
    'products:write',
    'categories:read',
    'categories:write',
    'settings:read',
    'analytics:read',
  ],
  viewer: [
    'stores:read',
    'products:read',
    'categories:read',
    'settings:read',
    'analytics:read',
    'logs:read',
  ],
}

export function hasTenantPermission(
  role: TenantRole | undefined | null,
  permission: TenantPermission
): boolean {
  if (!role) return false
  return TENANT_ROLE_PERMISSIONS[role]?.includes(permission) ?? false
}
