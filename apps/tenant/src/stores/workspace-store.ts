import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface WorkspaceState {
  activeTenantId: string | null
  activeStoreId: string | null
  setActiveTenant: (tenantId: string | null) => void
  setActiveStore: (storeId: string | null) => void
  resetWorkspace: () => void
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      activeTenantId: null,
      activeStoreId: null,
      setActiveTenant: (activeTenantId) =>
        set({
          activeTenantId,
          activeStoreId: null,
        }),
      setActiveStore: (activeStoreId) => set({ activeStoreId }),
      resetWorkspace: () => set({ activeTenantId: null, activeStoreId: null }),
    }),
    {
      name: 'catalog-tenant-workspace',
    }
  )
)
