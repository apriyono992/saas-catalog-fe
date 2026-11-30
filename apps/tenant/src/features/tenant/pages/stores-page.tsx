import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertCircle, CheckCircle2, Globe, Loader2, Plus, Store } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PageHeader } from '@/components/common/page-header'
import { StatusBadge } from '@/components/common/status-badge'
import { cmsEnv } from '@/config/env'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { getApiErrorMessage } from '@/services/http/error'
import {
  checkStoreSubdomain,
  createStoreInTenant,
  getStoreProvisioningJob,
  listTenantStores,
  updateTenantStore,
} from '@/services/tenant/workspace.api'
import { useWorkspaceStore } from '@/stores/workspace-store'

export default function StoresPage() {
  const queryClient = useQueryClient()
  const { activeTenantId, activeStoreId, setActiveStore } = useWorkspaceStore()
  const [createOpen, setCreateOpen] = useState(false)
  const [storeName, setStoreName] = useState('')
  const [subdomain, setSubdomain] = useState('')
  const [activeJobId, setActiveJobId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const storesQuery = useQuery({
    queryKey: ['tenant-workspace', 'stores', activeTenantId],
    queryFn: listTenantStores,
    enabled: !!activeTenantId,
  })

  const debouncedSubdomain = useDebouncedValue(subdomain.trim().toLowerCase(), 350)
  const availabilityQuery = useQuery({
    queryKey: ['store-subdomain-check', debouncedSubdomain],
    queryFn: () => checkStoreSubdomain(debouncedSubdomain),
    enabled: debouncedSubdomain.length > 0,
    retry: false,
  })

  const jobQuery = useQuery({
    queryKey: ['store-provisioning-job', activeJobId],
    queryFn: () => getStoreProvisioningJob(activeJobId!),
    enabled: !!activeJobId,
    refetchInterval: (q) => {
      const st = q.state.data?.status
      return st === 'completed' || st === 'failed' ? false : 1000
    },
  })

  useEffect(() => {
    if (!activeJobId || !jobQuery.data) return
    if (jobQuery.data.status === 'completed') {
      void queryClient.invalidateQueries({ queryKey: ['tenant-workspace', 'stores', activeTenantId] })
      if (jobQuery.data.storeId) setActiveStore(jobQuery.data.storeId)
      toast.success(`Toko "${jobQuery.data.storeName}" berhasil dibuat (${jobQuery.data.hostname})`)
      setActiveJobId(null)
      setStoreName('')
      setSubdomain('')
      setCreateOpen(false)
    } else if (jobQuery.data.status === 'failed') {
      setError(jobQuery.data.errorMessage ?? 'Gagal membuat toko')
      setActiveJobId(null)
    }
  }, [activeJobId, jobQuery.data, queryClient, activeTenantId, setActiveStore])

  async function handleCreateStore(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const sub = subdomain.trim().toLowerCase()
    if (!storeName.trim() || !sub) {
      setError('Nama toko dan subdomain wajib diisi.')
      return
    }
    if (availabilityQuery.data && !availabilityQuery.data.available) {
      setError('Subdomain tidak tersedia atau termasuk reserved.')
      return
    }
    setIsSubmitting(true)
    try {
      const job = await createStoreInTenant({ name: storeName.trim(), subdomain: sub })
      setActiveJobId(job.id)
      toast.info('Permintaan pembuatan toko masuk ke antrian…')
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function toggleStoreStatus(storeId: string, current: 'active' | 'suspended') {
    const next = current === 'active' ? 'suspended' : 'active'
    await updateTenantStore(storeId, { status: next })
    await queryClient.invalidateQueries({ queryKey: ['tenant-workspace', 'stores', activeTenantId] })
    toast.success(`Status toko diubah menjadi ${next}`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stores"
        description="Kelola semua toko publik di dalam tenant aktif Anda."
        actions={
          <Button onClick={() => setCreateOpen(true)} disabled={!activeTenantId}>
            <Plus className="mr-2 size-4" />
            Buat Store Baru
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(storesQuery.data ?? []).map((store) => (
          <Card key={store.id} className={store.id === activeStoreId ? 'ring-2 ring-primary' : undefined}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Store className="size-4 text-primary" />
                  <CardTitle className="text-base">{store.name}</CardTitle>
                </div>
                <StatusBadge
                  label={store.status}
                  variant={store.status === 'active' ? 'success' : 'warning'}
                />
              </div>
              <CardDescription className="flex items-center gap-1.5 font-mono text-xs pt-1">
                <Globe className="size-3.5" />
                {store.domains[0]?.hostname ?? 'Belum ada domain'}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-2">
              {store.id === activeStoreId ? (
                <Badge variant="secondary">Sedang Aktif</Badge>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setActiveStore(store.id)}>
                  Pilih Store
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => void toggleStoreStatus(store.id, store.status)}
              >
                {store.status === 'active' ? 'Suspend' : 'Aktifkan'}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Buat Store Baru</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateStore} noValidate>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="new-store-name">Nama Toko</FieldLabel>
                <Input
                  id="new-store-name"
                  placeholder="Contoh: Cabang Jakarta"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="new-store-subdomain">Subdomain</FieldLabel>
                <div className="flex items-center gap-2">
                  <Input
                    id="new-store-subdomain"
                    placeholder="cabang-jkt"
                    value={subdomain}
                    onChange={(e) => setSubdomain(e.target.value)}
                  />
                  {cmsEnv.publicBaseDomain && (
                    <span className="text-sm font-mono text-muted-foreground shrink-0">
                      .{cmsEnv.publicBaseDomain}
                    </span>
                  )}
                </div>
                {debouncedSubdomain && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs">
                    {availabilityQuery.isFetching ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                        <span className="text-muted-foreground">Mengecek ketersediaan…</span>
                      </>
                    ) : availabilityQuery.data?.available ? (
                      <>
                        <CheckCircle2 className="size-3.5 text-emerald-600" />
                        <span className="text-emerald-600 font-medium">
                          Tersedia ({availabilityQuery.data.hostname})
                        </span>
                      </>
                    ) : availabilityQuery.data ? (
                      <>
                        <AlertCircle className="size-3.5 text-destructive" />
                        <span className="text-destructive">Subdomain tidak tersedia / reserved.</span>
                      </>
                    ) : null}
                  </div>
                )}
                <FieldDescription>
                  Pembuatan store diproses melalui antrian agar bebas bentrok subdomain.
                </FieldDescription>
              </Field>
              {error && <FieldError errors={[{ message: error }]} />}
            </FieldGroup>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting || !!activeJobId}>
                {activeJobId ? 'Memproses Antrian…' : isSubmitting ? 'Mengirim…' : 'Buat Store'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
