import {
  LayoutDashboard,
  Package,
  FolderTree,
  Settings,
  Palette,
  BarChart3,
  History,
  Users,
  Store,
} from 'lucide-react'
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

export const TENANT_NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/stores', label: 'Stores', icon: Store },
      { to: '/team', label: 'Tim & RBAC', icon: Users },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { to: '/products', label: 'Products', icon: Package },
      { to: '/categories', label: 'Categories', icon: FolderTree },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
      { to: '/activity-logs', label: 'Activity logs', icon: History },
    ],
  },
  {
    label: 'Store Settings',
    items: [
      { to: '/settings', label: 'Settings', icon: Settings },
      { to: '/appearance', label: 'Appearance', icon: Palette },
    ],
  },
]

export function getNavGroupsForRole(_role: Role | undefined): NavGroup[] {
  return TENANT_NAV_GROUPS
}
