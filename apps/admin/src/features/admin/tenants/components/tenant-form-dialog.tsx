import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, Globe, Loader2, Mail, Phone, ShieldCheck, Store, User } from 'lucide-react'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel, FieldError, FieldDescription } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { PasswordInput } from '@/components/ui/password-input'
import { Button } from '@/components/ui/button'
import { Stepper } from '@/components/common/stepper'
import { cmsEnv } from '@/config/env'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { tenantSchema, type TenantFormValues } from '@/features/admin/tenants/tenant.schema'
import {
  tenantKeys,
  useCheckSubdomainQuery,
  useCreateTenantMutation,
  useProvisioningJobQuery,
  useUpdateTenantMutation,
} from '@/features/admin/tenants/api/tenants.queries'
import type { Tenant, CreateTenantDto } from '@/types/api/platform.types'

interface TenantFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenant?: Tenant | null
}

const ONBOARDING_STEPS = [
  { id: 1, label: 'Toko & Domain' },
  { id: 2, label: 'Akun Admin' },
  { id: 3, label: 'Kontak & Sosmed' },
  { id: 4, label: 'Review' },
]

export function TenantFormDialog({ open, onOpenChange, tenant }: TenantFormDialogProps) {
  const isEditing = !!tenant
  const queryClient = useQueryClient()
  const [step, setStep] = useState(1)
  const [activeJobId, setActiveJobId] = useState<string | null>(null)

  const form = useForm<TenantFormValues>({
    resolver: zodResolver(tenantSchema),
    values: {
      name: tenant?.name ?? '',
      subdomain: '',
      adminEmail: '',
      adminPassword: '',
      adminPasswordConfirm: '',
      description: '',
      contactEmail: '',
      contactPhone: '',
      socialWhatsapp: '',
      socialInstagram: '',
      socialTiktok: '',
      socialFacebook: '',
    },
  })

  const subdomainValue = form.watch('subdomain') ?? ''
  const debouncedSubdomain = useDebouncedValue(subdomainValue.trim().toLowerCase(), 350)
  const availabilityQuery = useCheckSubdomainQuery(debouncedSubdomain)
  const jobQuery = useProvisioningJobQuery(activeJobId)

  const createMutation = useCreateTenantMutation()
  const updateMutation = useUpdateTenantMutation()
  const isJobRunning = !!activeJobId && jobQuery.data?.status !== 'completed' && jobQuery.data?.status !== 'failed'
  const isPending = createMutation.isPending || updateMutation.isPending || isJobRunning

  useEffect(() => {
    if (!activeJobId || !jobQuery.data) return
    if (jobQuery.data.status === 'completed') {
      void queryClient.invalidateQueries({ queryKey: tenantKeys.list() })
      toast.success(`Toko "${jobQuery.data.tenantName}" berhasil dibuat (${jobQuery.data.hostname})`)
      setActiveJobId(null)
      setStep(1)
      form.reset()
      onOpenChange(false)
    } else if (jobQuery.data.status === 'failed') {
      toast.error(jobQuery.data.errorMessage || 'Gagal membuat toko dalam antrian')
      setActiveJobId(null)
    }
  }, [activeJobId, jobQuery.data, queryClient, form, onOpenChange])

  function handleClose(nextOpen: boolean) {
    if (!nextOpen) {
      setActiveJobId(null)
      setStep(1)
      form.reset()
    }
    onOpenChange(nextOpen)
  }

  async function nextToStep(targetStep: number) {
    let valid = false
    if (step === 1) {
      valid = await form.trigger(['name', 'subdomain'])
      if (valid && !isEditing) {
        if (!subdomainValue.trim()) {
          form.setError('subdomain', { message: 'Subdomain wajib diisi' })
          return
        }
        if (availabilityQuery.data && !availabilityQuery.data.available) {
          form.setError('subdomain', { message: 'Subdomain tidak tersedia atau termasuk reserved' })
          return
        }
      }
    } else if (step === 2) {
      valid = await form.trigger(['adminEmail', 'adminPassword', 'adminPasswordConfirm'])
    } else if (step === 3) {
      valid = await form.trigger([
        'description',
        'contactEmail',
        'contactPhone',
        'socialWhatsapp',
        'socialInstagram',
        'socialTiktok',
        'socialFacebook',
      ])
    }
    if (valid) {
      setStep(targetStep)
    }
  }

  function onSubmit(values: TenantFormValues) {
    if (isEditing) {
      const dto = {
        name: values.name,
        subdomain: values.subdomain?.trim().toLowerCase() || undefined,
      }
      updateMutation.mutate(
        { id: tenant.id, dto },
        {
          onSuccess: () => {
            toast.success('Tenant updated')
            handleClose(false)
          },
        }
      )
    } else {
      const sub = values.subdomain?.trim().toLowerCase()
      if (!sub) {
        form.setError('subdomain', { message: 'Subdomain wajib diisi' })
        setStep(1)
        return
      }
      const dto: CreateTenantDto = {
        name: values.name.trim(),
        subdomain: sub,
        adminEmail: values.adminEmail?.trim() || undefined,
        adminPassword: values.adminPassword?.trim() || undefined,
        description: values.description?.trim() || undefined,
        contactEmail: values.contactEmail?.trim() || undefined,
        contactPhone: values.contactPhone?.trim() || undefined,
        socialWhatsapp: values.socialWhatsapp?.trim() || undefined,
        socialInstagram: values.socialInstagram?.trim() || undefined,
        socialTiktok: values.socialTiktok?.trim() || undefined,
        socialFacebook: values.socialFacebook?.trim() || undefined,
      }
      createMutation.mutate(dto, {
        onSuccess: (job) => {
          setActiveJobId(job.id)
          toast.info(`Permintaan pembuatan toko "${job.tenantName}" masuk ke antrian`)
        },
      })
    }
  }

  const availabilityReasonLabel = (reason?: string) => {
    switch (reason) {
      case 'reserved':
        return 'Subdomain ini direservasi oleh sistem (tidak dapat digunakan).'
      case 'taken':
        return 'Subdomain sudah digunakan oleh toko lain.'
      case 'queued':
        return 'Subdomain sedang dalam antrian pembuatan.'
      case 'invalid_format':
        return 'Format subdomain tidak valid.'
      default:
        return 'Subdomain tidak tersedia.'
    }
  }

  const values = form.watch()

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Tenant' : 'Onboarding Tenant Baru'}</DialogTitle>
        </DialogHeader>

        {!isEditing && (
          <div className="py-2">
            <Stepper
              steps={ONBOARDING_STEPS}
              currentStep={step}
              onStepClick={(targetStep) => {
                if (targetStep < step) setStep(targetStep)
              }}
            />
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          {/* EDIT MODE: Simple Name & Domain */}
          {isEditing && (
            <FieldGroup>
              <Field data-invalid={!!form.formState.errors.name}>
                <FieldLabel htmlFor="tenant-name">Name</FieldLabel>
                <Input id="tenant-name" aria-invalid={!!form.formState.errors.name} {...form.register('name')} />
                <FieldError errors={[form.formState.errors.name]} />
              </Field>

              <Field data-invalid={!!form.formState.errors.subdomain}>
                <FieldLabel htmlFor="tenant-subdomain">
                  Subdomain <span className="text-muted-foreground font-normal">(optional)</span>
                </FieldLabel>
                <div className="flex items-center gap-2">
                  <Input
                    id="tenant-subdomain"
                    placeholder="tokoku"
                    aria-invalid={!!form.formState.errors.subdomain}
                    {...form.register('subdomain')}
                  />
                  {cmsEnv.publicBaseDomain && (
                    <span className="text-sm text-muted-foreground shrink-0">.{cmsEnv.publicBaseDomain}</span>
                  )}
                </div>
                <FieldError errors={[form.formState.errors.subdomain]} />
                <FieldDescription>
                  Menambahkan subdomain di sini akan mendaftarkan alamat toko baru untuk tenant ini.
                </FieldDescription>
              </Field>

              <DialogFooter className="mt-4">
                <Button type="button" variant="outline" onClick={() => handleClose(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? 'Menyimpan…' : 'Simpan'}
                </Button>
              </DialogFooter>
            </FieldGroup>
          )}

          {/* CREATE ONBOARDING MODE */}
          {!isEditing && (
            <div className="space-y-4 pt-2">
              {/* STEP 1: Toko & Domain */}
              {step === 1 && (
                <FieldGroup>
                  <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground flex items-center gap-2">
                    <Store className="size-4 text-primary shrink-0" />
                    <span>Langkah 1: Tentukan identitas tenant dan domain storefront utama.</span>
                  </div>

                  <Field data-invalid={!!form.formState.errors.name}>
                    <FieldLabel htmlFor="tenant-name">Nama Tenant / Toko *</FieldLabel>
                    <Input
                      id="tenant-name"
                      placeholder="Contoh: Butik Cantik, Toko Elektronik Jaya"
                      aria-invalid={!!form.formState.errors.name}
                      {...form.register('name')}
                    />
                    <FieldError errors={[form.formState.errors.name]} />
                  </Field>

                  <Field data-invalid={!!form.formState.errors.subdomain}>
                    <FieldLabel htmlFor="tenant-subdomain">Subdomain Toko *</FieldLabel>
                    <div className="flex items-center gap-2">
                      <Input
                        id="tenant-subdomain"
                        placeholder="tokoku"
                        aria-invalid={!!form.formState.errors.subdomain}
                        {...form.register('subdomain')}
                      />
                      {cmsEnv.publicBaseDomain && (
                        <span className="text-sm font-mono text-muted-foreground shrink-0">
                          .{cmsEnv.publicBaseDomain}
                        </span>
                      )}
                    </div>
                    <FieldError errors={[form.formState.errors.subdomain]} />
                    {debouncedSubdomain && (
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs">
                        {availabilityQuery.isFetching ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                            <span className="text-muted-foreground">Mengecek ketersediaan subdomain…</span>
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
                            <span className="text-destructive">
                              {availabilityReasonLabel(availabilityQuery.data.reason)}
                            </span>
                          </>
                        ) : null}
                      </div>
                    )}
                    <FieldDescription>
                      Subdomain unik untuk alamat storefront toko. Subdomain sistem (admin, cms, helpdesk, dll.) tidak dapat digunakan.
                    </FieldDescription>
                  </Field>

                  <DialogFooter className="mt-6 flex justify-between sm:justify-between">
                    <Button type="button" variant="outline" onClick={() => handleClose(false)}>
                      Batal
                    </Button>
                    <Button type="button" onClick={() => nextToStep(2)}>
                      Lanjut ke Akun Admin
                      <ArrowRight className="size-4 ml-1" />
                    </Button>
                  </DialogFooter>
                </FieldGroup>
              )}

              {/* STEP 2: Akun Admin */}
              {step === 2 && (
                <FieldGroup>
                  <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground flex items-center gap-2">
                    <User className="size-4 text-primary shrink-0" />
                    <span>
                      Langkah 2: Buat akun login administrator awal untuk pemilik toko ini (opsional).
                    </span>
                  </div>

                  <Field data-invalid={!!form.formState.errors.adminEmail}>
                    <FieldLabel htmlFor="tenant-admin-email">Email Admin</FieldLabel>
                    <Input
                      id="tenant-admin-email"
                      type="email"
                      placeholder="admin@tokosaya.com"
                      aria-invalid={!!form.formState.errors.adminEmail}
                      {...form.register('adminEmail')}
                    />
                    <FieldError errors={[form.formState.errors.adminEmail]} />
                  </Field>

                  <Field data-invalid={!!form.formState.errors.adminPassword}>
                    <FieldLabel htmlFor="tenant-admin-password">Password</FieldLabel>
                    <PasswordInput
                      id="tenant-admin-password"
                      placeholder="Minimal 8 karakter"
                      aria-invalid={!!form.formState.errors.adminPassword}
                      {...form.register('adminPassword')}
                    />
                    <FieldError errors={[form.formState.errors.adminPassword]} />
                  </Field>

                  <Field data-invalid={!!form.formState.errors.adminPasswordConfirm}>
                    <FieldLabel htmlFor="tenant-admin-password-confirm">Konfirmasi Password</FieldLabel>
                    <PasswordInput
                      id="tenant-admin-password-confirm"
                      aria-invalid={!!form.formState.errors.adminPasswordConfirm}
                      {...form.register('adminPasswordConfirm')}
                    />
                    <FieldError errors={[form.formState.errors.adminPasswordConfirm]} />
                  </Field>

                  <DialogFooter className="mt-6 flex justify-between sm:justify-between">
                    <Button type="button" variant="outline" onClick={() => setStep(1)}>
                      <ArrowLeft className="size-4 mr-1" />
                      Kembali
                    </Button>
                    <div className="flex gap-2">
                      <Button type="button" variant="ghost" onClick={() => setStep(3)}>
                        Lewati
                      </Button>
                      <Button type="button" onClick={() => nextToStep(3)}>
                        Lanjut ke Kontak & Sosmed
                        <ArrowRight className="size-4 ml-1" />
                      </Button>
                    </div>
                  </DialogFooter>
                </FieldGroup>
              )}

              {/* STEP 3: Kontak & Sosmed */}
              {step === 3 && (
                <FieldGroup>
                  <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground flex items-center gap-2">
                    <Phone className="size-4 text-primary shrink-0" />
                    <span>Langkah 3: Informasi profil, kontak publik, dan tautan sosial media toko.</span>
                  </div>

                  <Field data-invalid={!!form.formState.errors.description}>
                    <FieldLabel htmlFor="tenant-description">Deskripsi Singkat Toko</FieldLabel>
                    <Textarea
                      id="tenant-description"
                      rows={2}
                      placeholder="Jual aneka produk fashion berkualitas..."
                      aria-invalid={!!form.formState.errors.description}
                      {...form.register('description')}
                    />
                    <FieldError errors={[form.formState.errors.description]} />
                  </Field>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field data-invalid={!!form.formState.errors.contactPhone}>
                      <FieldLabel htmlFor="tenant-contact-phone">No. Telepon / WhatsApp Toko</FieldLabel>
                      <Input
                        id="tenant-contact-phone"
                        placeholder="08123456789"
                        aria-invalid={!!form.formState.errors.contactPhone}
                        {...form.register('contactPhone')}
                      />
                      <FieldError errors={[form.formState.errors.contactPhone]} />
                    </Field>

                    <Field data-invalid={!!form.formState.errors.contactEmail}>
                      <FieldLabel htmlFor="tenant-contact-email">Email Publik Toko</FieldLabel>
                      <Input
                        id="tenant-contact-email"
                        type="email"
                        placeholder="kontak@tokosaya.com"
                        aria-invalid={!!form.formState.errors.contactEmail}
                        {...form.register('contactEmail')}
                      />
                      <FieldError errors={[form.formState.errors.contactEmail]} />
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field data-invalid={!!form.formState.errors.socialInstagram}>
                      <FieldLabel htmlFor="tenant-social-instagram">Username Instagram</FieldLabel>
                      <Input
                        id="tenant-social-instagram"
                        placeholder="tokosaya_official"
                        aria-invalid={!!form.formState.errors.socialInstagram}
                        {...form.register('socialInstagram')}
                      />
                      <FieldError errors={[form.formState.errors.socialInstagram]} />
                    </Field>

                    <Field data-invalid={!!form.formState.errors.socialTiktok}>
                      <FieldLabel htmlFor="tenant-social-tiktok">Username TikTok</FieldLabel>
                      <Input
                        id="tenant-social-tiktok"
                        placeholder="@tokosaya"
                        aria-invalid={!!form.formState.errors.socialTiktok}
                        {...form.register('socialTiktok')}
                      />
                      <FieldError errors={[form.formState.errors.socialTiktok]} />
                    </Field>
                  </div>

                  <DialogFooter className="mt-6 flex justify-between sm:justify-between">
                    <Button type="button" variant="outline" onClick={() => setStep(2)}>
                      <ArrowLeft className="size-4 mr-1" />
                      Kembali
                    </Button>
                    <div className="flex gap-2">
                      <Button type="button" variant="ghost" onClick={() => setStep(4)}>
                        Lewati
                      </Button>
                      <Button type="button" onClick={() => nextToStep(4)}>
                        Lanjut ke Review
                        <ArrowRight className="size-4 ml-1" />
                      </Button>
                    </div>
                  </DialogFooter>
                </FieldGroup>
              )}

              {/* STEP 4: Review & Submit */}
              {step === 4 && (
                <div className="space-y-4">
                  <div className="rounded-lg bg-primary/10 p-3 text-xs text-primary flex items-center gap-2">
                    <ShieldCheck className="size-4 text-primary shrink-0" />
                    <span>Langkah 4: Konfirmasi data tenant sebelum sistem membuat toko baru.</span>
                  </div>

                  <div className="space-y-3 rounded-lg border p-4 bg-muted/20 text-xs">
                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="font-semibold text-sm flex items-center gap-1.5">
                        <Store className="size-4 text-muted-foreground" />
                        {values.name || '(Belum ada nama)'}
                      </span>
                      {values.subdomain ? (
                        <span className="flex items-center gap-1 font-mono text-muted-foreground">
                          <Globe className="size-3" />
                          {values.subdomain.trim().toLowerCase()}
                          {cmsEnv.publicBaseDomain ? `.${cmsEnv.publicBaseDomain}` : ''}
                        </span>
                      ) : (
                        <span className="text-muted-foreground italic">Belum ada subdomain</span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <p className="text-muted-foreground font-medium flex items-center gap-1">
                          <Mail className="size-3" /> Admin Login:
                        </p>
                        <p className="font-mono mt-0.5">
                          {values.adminEmail || <span className="italic text-muted-foreground">Belum diset</span>}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground font-medium flex items-center gap-1">
                          <Phone className="size-3" /> Kontak / WA:
                        </p>
                        <p className="mt-0.5">
                          {values.contactPhone || (
                            <span className="italic text-muted-foreground">Belum diset</span>
                          )}
                        </p>
                      </div>
                    </div>

                    {(values.socialInstagram || values.socialTiktok) && (
                      <div className="grid grid-cols-2 gap-2 pt-1 border-t">
                        {values.socialInstagram && (
                          <div>
                            <p className="text-muted-foreground font-medium">Instagram:</p>
                            <p className="mt-0.5 font-medium">@{values.socialInstagram}</p>
                          </div>
                        )}
                        {values.socialTiktok && (
                          <div>
                            <p className="text-muted-foreground font-medium">TikTok:</p>
                            <p className="mt-0.5 font-medium">{values.socialTiktok}</p>
                          </div>
                        )}
                      </div>
                    )}

                    {values.description && (
                      <div className="border-t pt-2">
                        <p className="text-muted-foreground font-medium">Deskripsi:</p>
                        <p className="mt-0.5 text-muted-foreground line-clamp-2">{values.description}</p>
                      </div>
                    )}
                  </div>

                  <DialogFooter className="mt-6 flex justify-between sm:justify-between">
                    <Button type="button" variant="outline" onClick={() => setStep(3)}>
                      <ArrowLeft className="size-4 mr-1" />
                      Kembali
                    </Button>
                    <Button type="submit" disabled={isPending}>
                      <Check className="size-4 mr-1" />
                      {isPending ? 'Membuat Tenant…' : 'Buat Tenant Sekarang'}
                    </Button>
                  </DialogFooter>
                </div>
              )}
            </div>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
