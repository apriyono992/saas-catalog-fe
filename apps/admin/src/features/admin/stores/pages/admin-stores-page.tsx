import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Globe, Store } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { cmsClient } from '@/services/http/cms-client'

interface PlatformStoreItem {
  id: string
  tenantId: string
  tenantName: string
  name: string
  status: 'active' | 'suspended'
  domains: Array<{ id: string; hostname: string }>
}

export default function AdminStoresPage() {
  const queryClient = useQueryClient()
  const storesQuery = useQuery({
    queryKey: ['admin', 'stores'],
    queryFn: () => cmsClient.get<PlatformStoreItem[]>('/admin/stores').then((r) => r.data),
  })

  async function toggleStatus(store: PlatformStoreItem) {
    const action = store.status === 'active' ? 'suspend' : 'activate'
    await cmsClient.post(`/admin/stores/${store.id}/${action}`)
    await queryClient.invalidateQueries({ queryKey: ['admin', 'stores'] })
    toast.success(`Store "${store.name}" updated`)
  }

  return (
    <div className="space-y-6">
      <PageHeader title="All Stores" description="Monitoring dan kontrol status seluruh store lintas tenant." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(storesQuery.data ?? []).map((store) => (
          <Card key={store.id}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Store className="size-4 text-primary" />
                  <CardTitle className="text-base">{store.name}</CardTitle>
                </div>
                <StatusBadge label={store.status} variant={store.status === 'active' ? 'success' : 'warning'} />
              </div>
              <CardDescription className="text-xs">
                Tenant: <span className="font-medium text-foreground">{store.tenantName}</span>
              </CardDescription>
              <CardDescription className="flex items-center gap-1.5 font-mono text-xs">
                <Globe className="size-3.5" />
                {store.domains[0]?.hostname ?? '—'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button size="sm" variant="outline" onClick={() => void toggleStatus(store)}>
                {store.status === 'active' ? 'Suspend Store' : 'Activate Store'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
