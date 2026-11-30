import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { getApiErrorMessage } from '@/services/http/error'
import { getTenantProfile, registerTenantUser } from '@/services/tenant/workspace.api'
import { useAuthStore } from '@/stores/auth-store'

export function RegisterPage() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!name.trim() || !email.trim() || password.length < 8) {
      setError('Nama, email valid, dan password minimal 8 karakter wajib diisi.')
      return
    }

    setIsPending(true)
    try {
      const tokens = await registerTenantUser({ name: name.trim(), email: email.trim(), password })
      useAuthStore.getState().setTokens(tokens)
      const profile = await getTenantProfile()
      setSession({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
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
      toast.success('Registrasi berhasil! Silakan buat tenant pertama Anda.')
      navigate('/stores', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err))
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Daftar Akun Tenant</CardTitle>
        <CardDescription>
          Buat akun untuk mengelola toko Anda sendiri atau menerima undangan dari tenant lain.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="reg-name">Nama Lengkap</FieldLabel>
              <Input
                id="reg-name"
                placeholder="Nama Anda"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="reg-email">Email</FieldLabel>
              <Input
                id="reg-email"
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="reg-password">Password</FieldLabel>
              <PasswordInput
                id="reg-password"
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {error && <FieldError errors={[{ message: error }]} />}
            </Field>
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? 'Mendaftar…' : 'Daftar Sekarang'}
            </Button>
          </FieldGroup>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-primary underline-offset-4 hover:underline">
            Masuk di sini
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
