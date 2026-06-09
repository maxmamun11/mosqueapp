import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { Plus, Pencil, Trash2, Phone, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import api from '@/api/axios'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'

interface Member { id: string; name: string; position: string; photoUrl?: string; phone?: string; email?: string; displayOrder: number }

export default function CommitteePage() {
  const { t } = useTranslation(['committee', 'common'])
  const { user } = useAuthStore()
  const isAdmin = user?.role === 'admin'
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Member | null>(null)
  const [form, setForm] = useState({ name: '', position: '', phone: '', email: '', displayOrder: '0' })
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['committee'],
    queryFn: () => api.get('/committee'),
  })
  const members = (data?.data as Member[]) ?? []

  function openCreate() { setEditing(null); setForm({ name: '', position: '', phone: '', email: '', displayOrder: '0' }); setOpen(true) }
  function openEdit(m: Member) { setEditing(m); setForm({ name: m.name, position: m.position, phone: m.phone ?? '', email: m.email ?? '', displayOrder: String(m.displayOrder) }); setOpen(true) }

  const saveMutation = useMutation({
    mutationFn: () => editing
      ? api.patch(`/committee/${editing.id}`, { ...form, displayOrder: Number(form.displayOrder) })
      : api.post('/committee', { ...form, displayOrder: Number(form.displayOrder) }),
    onSuccess: () => {
      toast.success(editing ? t('member_updated') : t('member_added'))
      qc.invalidateQueries({ queryKey: ['committee'] })
      setOpen(false)
    },
    onError: (err: unknown) => toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('common:no_records')),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/committee/${id}`),
    onSuccess: () => { toast.success(t('member_removed')); qc.invalidateQueries({ queryKey: ['committee'] }) },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('committee_members')}</h1>
          <p className="text-sm text-slate-500">{t('mosque_committee')}</p>
        </div>
        {isAdmin && <Button onClick={openCreate}><Plus className="h-4 w-4" />{t('add_member')}</Button>}
      </div>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {members.length === 0 && <div className="col-span-3 text-center py-16 text-slate-400">{t('no_members')}</div>}
          {members.map(m => (
            <Card key={m.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {m.photoUrl ? (
                      <img src={m.photoUrl} alt={m.name} className="h-12 w-12 rounded-full object-cover" />
                    ) : (
                      <div className="h-12 w-12 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 font-bold text-lg">
                        {m.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-500">{m.position}</p>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(m)}><Pencil className="h-3 w-3" /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => deleteMutation.mutate(m.id)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  {m.phone && <p className="flex items-center gap-1 text-xs text-slate-500"><Phone className="h-3 w-3" />{m.phone}</p>}
                  {m.email && <p className="flex items-center gap-1 text-xs text-slate-500"><Mail className="h-3 w-3" />{m.email}</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogHeader>
          <DialogTitle>{editing ? t('edit_member') : t('add_member')}</DialogTitle>
          <DialogClose onClose={() => setOpen(false)} />
        </DialogHeader>
        <DialogContent>
          <div className="space-y-4">
            <div><Label>{t('full_name')}</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder={t('name_placeholder')} /></div>
            <div><Label>{t('position')}</Label><Input value={form.position} onChange={e => setForm(p => ({ ...p, position: e.target.value }))} placeholder={t('position_placeholder')} /></div>
            <div><Label>{t('phone')}</Label><Input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} /></div>
            <div><Label>{t('email')}</Label><Input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} /></div>
            <div><Label>{t('display_order')}</Label><Input type="number" value={form.displayOrder} onChange={e => setForm(p => ({ ...p, displayOrder: e.target.value }))} /></div>
            <Button className="w-full" loading={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              {editing ? t('update') : t('add_member')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
