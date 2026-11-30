import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Copy, MailPlus, Trash2, UserPlus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/common/page-header'
import type { TenantRole } from '@/lib/rbac'
import { getApiErrorMessage } from '@/services/http/error'
import {
  createTenantInvitation,
  listTenantInvitations,
  listTenantMembers,
  removeTenantMember,
  revokeTenantInvitation,
  updateTenantMemberRole,
} from '@/services/tenant/workspace.api'
import { useWorkspaceStore } from '@/stores/workspace-store'

const ROLES: { value: TenantRole; label: string; desc: string }[] = [
  { value: 'owner', label: 'Owner', desc: 'Akses penuh ke semua store, tim, & pengaturan' },
  { value: 'admin', label: 'Admin', desc: 'Kelola store, produk, undang editor/viewer' },
  { value: 'editor', label: 'Editor', desc: 'Kelola produk dan kategori' },
  { value: 'viewer', label: 'Viewer', desc: 'Hanya lihat data & analitik (read-only)' },
]

export default function TeamPage() {
  const queryClient = useQueryClient()
  const activeTenantId = useWorkspaceStore((s) => s.activeTenantId)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<TenantRole>('editor')
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null)
  const [isInviting, setIsInviting] = useState(false)

  const membersQuery = useQuery({
    queryKey: ['tenant-workspace', 'members', activeTenantId],
    queryFn: listTenantMembers,
    enabled: !!activeTenantId,
  })

  const invitationsQuery = useQuery({
    queryKey: ['tenant-workspace', 'invitations', activeTenantId],
    queryFn: listTenantInvitations,
    enabled: !!activeTenantId,
  })

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    setIsInviting(true)
    try {
      const created = await createTenantInvitation({ email: inviteEmail.trim(), role: inviteRole })
      setLastInviteUrl(created.inviteUrl ?? null)
      await queryClient.invalidateQueries({ queryKey: ['tenant-workspace', 'invitations', activeTenantId] })
      toast.success(`Undangan dikirim untuk ${created.email}`)
      setInviteEmail('')
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    } finally {
      setIsInviting(false)
    }
  }

  async function handleRoleChange(memberId: string, role: TenantRole) {
    try {
      await updateTenantMemberRole(memberId, role)
      await queryClient.invalidateQueries({ queryKey: ['tenant-workspace', 'members', activeTenantId] })
      toast.success('Role anggota berhasil diperbarui')
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    }
  }

  async function handleRemoveMember(memberId: string) {
    try {
      await removeTenantMember(memberId)
      await queryClient.invalidateQueries({ queryKey: ['tenant-workspace', 'members', activeTenantId] })
      toast.success('Anggota dihapus dari tenant')
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    }
  }

  async function handleRevokeInvite(id: string) {
    try {
      await revokeTenantInvitation(id)
      await queryClient.invalidateQueries({ queryKey: ['tenant-workspace', 'invitations', activeTenantId] })
      toast.success('Undangan dibatalkan')
    } catch (err) {
      toast.error(getApiErrorMessage(err))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tim & RBAC"
        description="Undang anggota tim via email dan atur hak akses role untuk mengelola CMS tenant."
        actions={
          <Button onClick={() => setInviteOpen(true)} disabled={!activeTenantId}>
            <UserPlus className="mr-2 size-4" />
            Invite User
          </Button>
        }
      />

      <Tabs defaultValue="members">
        <TabsList>
          <TabsTrigger value="members">Anggota Tim ({membersQuery.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="invitations">
            Undangan ({invitationsQuery.data?.filter((i) => i.status === 'pending').length ?? 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="members" className="pt-4 space-y-3">
          {(membersQuery.data ?? []).map((member) => (
            <Card key={member.id}>
              <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-medium text-sm">{member.name}</p>
                  <p className="text-xs text-muted-foreground">{member.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={member.role}
                    onValueChange={(val) => void handleRoleChange(member.id, val as TenantRole)}
                  >
                    <SelectTrigger className="w-32 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => void handleRemoveMember(member.id)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="invitations" className="pt-4 space-y-3">
          {(invitationsQuery.data ?? []).map((inv) => (
            <Card key={inv.id}>
              <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">{inv.email}</p>
                    <Badge variant="outline" className="uppercase text-[10px]">
                      {inv.role}
                    </Badge>
                    <Badge variant={inv.status === 'pending' ? 'secondary' : 'outline'} className="text-[10px]">
                      {inv.status}
                    </Badge>
                  </div>
                </div>
                {inv.status === 'pending' && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => void handleRevokeInvite(inv.id)}
                  >
                    Batalkan
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      <Dialog
        open={inviteOpen}
        onOpenChange={(o) => {
          setInviteOpen(o)
          if (!o) setLastInviteUrl(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MailPlus className="size-4 text-primary" />
              <span>Undang Anggota Tim</span>
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleInvite} noValidate>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="invite-email">Email</FieldLabel>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder="tim@email.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel>Role RBAC</FieldLabel>
                <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as TenantRole)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label} — {r.desc}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </FieldGroup>

            {lastInviteUrl && (
              <Card className="mt-4 bg-muted/40">
                <CardHeader className="py-2 px-3">
                  <CardTitle className="text-xs">Tautan Undangan Siap Dibagikan</CardTitle>
                  <CardDescription className="text-[11px] break-all font-mono">
                    {lastInviteUrl}
                  </CardDescription>
                </CardHeader>
                <CardContent className="pb-3 px-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      void navigator.clipboard.writeText(lastInviteUrl)
                      toast.success('Link undangan disalin')
                    }}
                  >
                    <Copy className="mr-1.5 size-3.5" />
                    Salin Link
                  </Button>
                </CardContent>
              </Card>
            )}

            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                Tutup
              </Button>
              <Button type="submit" disabled={isInviting}>
                {isInviting ? 'Mengirim…' : 'Kirim Undangan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
