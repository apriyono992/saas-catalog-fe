import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Building2, Check, ChevronsUpDown, Plus, Store } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CreateTenantDialog } from '@/features/tenant/components/create-tenant-dialog'
import { listMyTenants, listTenantStores } from '@/services/tenant/workspace.api'
import { useWorkspaceStore } from '@/stores/workspace-store'

export function SidebarWorkspaceSwitcher({ collapsed }: { collapsed?: boolean }) {
  const queryClient = useQueryClient()
  const [createTenantOpen, setCreateTenantOpen] = useState(false)
  const { activeTenantId, activeStoreId, setActiveTenant, setActiveStore } = useWorkspaceStore()

  const tenantsQuery = useQuery({
    queryKey: ['tenant-workspace', 'tenants'],
    queryFn: listMyTenants,
  })

  const storesQuery = useQuery({
    queryKey: ['tenant-workspace', 'stores', activeTenantId],
    queryFn: listTenantStores,
    enabled: !!activeTenantId,
  })

  // Auto-select first tenant if none selected
  useEffect(() => {
    const list = tenantsQuery.data ?? []
    if (list.length > 0 && (!activeTenantId || !list.some((t) => t.tenantId === activeTenantId))) {
      setActiveTenant(list[0].tenantId)
    }
  }, [tenantsQuery.data, activeTenantId, setActiveTenant])

  // Auto-select first store if none selected
  useEffect(() => {
    const stores = storesQuery.data ?? []
    if (stores.length > 0 && (!activeStoreId || !stores.some((s) => s.id === activeStoreId))) {
      setActiveStore(stores[0].id)
    }
  }, [storesQuery.data, activeStoreId, setActiveStore])

  const activeTenant = (tenantsQuery.data ?? []).find((t) => t.tenantId === activeTenantId)
  const activeStore = (storesQuery.data ?? []).find((s) => s.id === activeStoreId)

  function handleSelectTenant(tenantId: string) {
    setActiveTenant(tenantId)
    void queryClient.invalidateQueries()
  }

  function handleSelectStore(storeId: string) {
    setActiveStore(storeId)
    void queryClient.invalidateQueries()
  }

  return (
    <div className="space-y-2 border-b px-3 py-3">
      {/* Top-of-sidebar Tenant Switcher: switch between own tenant and invited tenants */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className="w-full justify-between px-2.5 h-10"
            title="Ganti Tenant Aktif"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Building2 className="size-4 shrink-0 text-primary" />
              {!collapsed && (
                <div className="flex items-center gap-1.5 min-w-0 text-left">
                  <span className="truncate text-xs font-semibold">
                    {activeTenant?.name ?? activeTenant?.tenantName ?? 'Pilih Tenant'}
                  </span>
                  {activeTenant && (
                    <Badge variant="secondary" className="text-[9px] uppercase px-1 py-0 shrink-0">
                      {activeTenant.role}
                    </Badge>
                  )}
                </div>
              )}
            </div>
            {!collapsed && <ChevronsUpDown className="size-3.5 text-muted-foreground shrink-0" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64" align="start">
          <DropdownMenuLabel>Workspace / Tenant Anda</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {(tenantsQuery.data ?? []).map((t) => (
            <DropdownMenuItem
              key={t.tenantId}
              onClick={() => handleSelectTenant(t.tenantId)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Building2 className="size-4 text-muted-foreground shrink-0" />
                <span className="truncate">{t.name ?? t.tenantName}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Badge variant="outline" className="text-[10px] uppercase">
                  {t.role}
                </Badge>
                {t.tenantId === activeTenantId && <Check className="size-3.5 text-primary" />}
              </div>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setCreateTenantOpen(true)}>
            <Plus className="mr-2 size-4" />
            <span>Buat Tenant Baru</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Store Switcher inside active tenant */}
      {activeTenantId && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-between px-2.5 h-8 text-xs text-muted-foreground hover:text-foreground"
              title="Ganti Store Aktif"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Store className="size-3.5 shrink-0" />
                {!collapsed && (
                  <span className="truncate">
                    {activeStore?.name ?? 'Pilih Store'}
                  </span>
                )}
              </div>
              {!collapsed && <ChevronsUpDown className="size-3 shrink-0" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-64" align="start">
            <DropdownMenuLabel>Store di Tenant Ini</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {(storesQuery.data ?? []).map((s) => (
              <DropdownMenuItem
                key={s.id}
                onClick={() => handleSelectStore(s.id)}
                className="flex items-center justify-between"
              >
                <span className="truncate">{s.name}</span>
                {s.id === activeStoreId && <Check className="size-3.5 text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <CreateTenantDialog open={createTenantOpen} onOpenChange={setCreateTenantOpen} />
    </div>
  )
}
