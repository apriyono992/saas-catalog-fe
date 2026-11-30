import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { cmsEnv } from '@/config/env'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { getApiErrorMessage } from '@/services/http/error'
import {
  checkStoreSubdomain,
  createOwnTenant,
  getStoreProvisioningJob,
} from '@/services/tenant/workspace.api'
import { useWorkspaceStore } from '@/stores/workspace-store'

interface CreateTenantDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateTenantDialog({ open, onOpenChange }: CreateTenantDialogProps) {
  const queryClient = useQueryClient()
  const setActiveTenant = useWorkspaceStore((s) => s.setActiveTenant)
  const setActiveStore = useWorkspaceStore((s) => s.setActiveStore)

  const [tenantName, setTenantName] = useState('')
  const [storeName, setStoreName] = useState('')
  const [subdomain, setSubdomain] = useState('')
  const [activeJobId, setActiveJobId] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const debouncedSubdomain = useDebouncedValue(subdomain.trim().toLowerCase(), 350)

  const availabilityQuery = useQuery({
    queryKey: ['tenant-subdomain-check', debouncedSubdomain],
    queryFn: () => checkStoreSubdomain(debouncedSubdomain),
    enabled: debouncedSubdomain.length > 0,
    retry: false,
  })

  const jobQuery = useQuery({
    queryKey: ['tenant-provisioning-job', activeJobId],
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
      void queryClient.invalidateQueries({ queryKey: ['tenant-workspace'] })
      if (jobQuery.data.tenantId) setActiveTenant(jobQuery.data.tenantId)
      if (jobQuery.data.storeId) setActiveStore(jobQuery.data.storeId)
      toast.success(`Tenant "${jobQuery.data.tenantName}" & toko berhasil dibuat!`)
      setActiveJobId(null)
      setTenantName('')
      setStoreName('')
      setSubdomain('')
      onOpenChange(false)
    } else if (jobQuery.data.status === 'failed') {
      setError(jobQuery.data.errorMessage ?? 'Gagal membuat tenant')
      setActiveJobId(null)
    }
  }, [activeJobId, jobQuery.data, queryClient, setActiveTenant, setActiveStore, onOpenChange])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const sub = subdomain.trim().toLowerCase()
    if (!tenantName.trim() || !storeName.trim() || !sub) {
      setError('Nama tenant, nama store pertama, dan subdomain wajib diisi.')
      return
    }
    if (availabilityQuery.data && !availabilityQuery.data.available) {
      setError('Subdomain tidak tersedia atau termasuk reserved.')
      return
    }

    setIsSubmitting(true)
    try {
      const job = await createOwnTenant({
        name: tenantName.trim(),
        storeName: storeName.trim(),
        subdomain: sub,
      })
      setActiveJobId(job.id)
      toast.info('Permintaan pembuatan tenant & toko masuk antrian…')
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Buat Tenant Baru</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="own-tenant-name">Nama Bisnis / Tenant</FieldLabel>
              <Input
                id="own-tenant-name"
                placeholder="Contoh: PT Maju Jaya"
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="own-store-name">Nama Toko Pertama</FieldLabel>
              <Input
                id="own-store-name"
                placeholder="Contoh: Maju Jaya Official"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="own-store-subdomain">Subdomain Toko</FieldLabel>
              <div className="flex items-center gap-2">
                <Input
                  id="own-store-subdomain"
                  placeholder="majujaya"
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
                Anda otomatis menjadi Owner dan dapat menambah toko maupun mengundang tim.
              </FieldDescription>
            </Field>
            {error && <FieldError errors={[{ message: error }]} />}
          </FieldGroup>
          <DialogFooter className="mt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting || !!activeJobId}>
              {activeJobId ? 'Memproses Antrian…' : isSubmitting ? 'Mengirim…' : 'Buat Tenant'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
