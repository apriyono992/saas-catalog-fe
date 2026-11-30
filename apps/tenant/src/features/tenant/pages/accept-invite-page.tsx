import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { CheckCircle2, MailCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { getApiErrorMessage } from '@/services/http/error'
import {
  acceptInvite,
  acceptInviteAuthenticated,
  getInviteInfo,
  getTenantProfile,
} from '@/services/tenant/workspace.api'
import { useAuthStore } from '@/stores/auth-store'
import { useWorkspaceStore } from '@/stores/workspace-store'

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const authStatus = useAuthStore((s) => s.status)
  const setSession = useAuthStore((s) => s.setSession)
  const setActiveTenant = useWorkspaceStore((s) => s.setActiveTenant)

  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  const inviteQuery = useQuery({
    queryKey: ['invite-info', token],
    queryFn: () => getInviteInfo(token),
    enabled: !!token,
    retry: false,
  })

  async function handleAccept(e: React.FormEvent) {
    e.preventDefault()
    if (!token) return
    setError(null)
    setIsPending(true)

    try {
      const res =
        authStatus === 'authenticated'
          ? await acceptInviteAuthenticated(token)
          : await acceptInvite({
              token,
              name: inviteQuery.data?.hasExistingAccount ? undefined : name.trim(),
              password,
            })

      useAuthStore.getState().setTokens({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
      })
      const profile = await getTenantProfile()
      setSession({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
        user: {
          id: profile.id,
          email: profile.email,
          tenantId: null,
          role: 'admin',
          isActive: profile.isActive,
          createdAt: profile.createdAt,
          updatedAt: profile.createdAt,
        },
      })
      setActiveTenant(res.tenantId)
      await queryClient.invalidateQueries({ queryKey: ['tenant-workspace'] })
      toast.success(`Berhasil bergabung ke ${inviteQuery.data?.tenantName ?? 'tenant'}!`)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setIsPending(false)
    }
  }

  if (!token) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Token Undangan Tidak Ditemukan</CardTitle>
          <CardDescription>Pastikan Anda membuka tautan undangan yang lengkap.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  if (inviteQuery.isLoading) {
    return (
      <Card className="w-full max-w-md">
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Memeriksa undangan…
        </CardContent>
      </Card>
    )
  }

  if (inviteQuery.isError || !inviteQuery.data) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Undangan Tidak Valid / Kedaluwarsa</CardTitle>
          <CardDescription>
            Silakan minta pemilik tenant untuk mengirim ulang undangan baru.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const info = inviteQuery.data

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <div className="flex items-center gap-2 text-primary mb-1">
          <MailCheck className="size-5" />
          <span className="text-xs font-semibold uppercase tracking-wide">Undangan Tenant</span>
        </div>
        <CardTitle>Bergabung ke {info.tenantName}</CardTitle>
        <CardDescription>
          Email <span className="font-medium text-foreground">{info.email}</span> diundang sebagai{' '}
          <Badge variant="secondary" className="uppercase text-[10px]">
            {info.role}
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleAccept} noValidate>
          <FieldGroup>
            {authStatus !== 'authenticated' && !info.hasExistingAccount && (
              <Field>
                <FieldLabel htmlFor="invite-name">Nama Lengkap</FieldLabel>
                <Input
                  id="invite-name"
                  placeholder="Nama Anda"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
            )}
            {authStatus !== 'authenticated' && (
              <Field>
                <FieldLabel htmlFor="invite-password">
                  {info.hasExistingAccount ? 'Password Akun Anda' : 'Buat Password (min. 8 karakter)'}
                </FieldLabel>
                <PasswordInput
                  id="invite-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            )}
            {error && <FieldError errors={[{ message: error }]} />}
            <Button type="submit" className="w-full" disabled={isPending}>
              <CheckCircle2 className="mr-2 size-4" />
              {isPending ? 'Memproses…' : 'Terima Undangan & Masuk'}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
