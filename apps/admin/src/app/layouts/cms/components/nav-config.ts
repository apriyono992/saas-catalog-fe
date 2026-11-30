import { Building2, Shield, Store, Users, ShoppingBag } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Role } from '@/types/common.types'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export interface NavGroup {
  label?: string
  items: NavItem[]
}

export const PLATFORM_ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Platform',
    items: [
      { to: '/tenants', label: 'Tenants', icon: Building2 },
      { to: '/stores', label: 'All Stores', icon: Store },
      { to: '/marketplaces', label: 'Marketplaces', icon: ShoppingBag },
    ],
  },
  {
    label: 'Users',
    items: [
      { to: '/admin-users', label: 'Admin Users', icon: Shield },
      { to: '/tenant-users', label: 'Tenant Users', icon: Users },
    ],
  },
]

export function getNavGroupsForRole(_role: Role | undefined): NavGroup[] {
  return PLATFORM_ADMIN_NAV_GROUPS
}
