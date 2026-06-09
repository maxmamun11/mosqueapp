import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Bell, Eye } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { announcementService } from '@/api/services'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/utils'
import type { Announcement, PaginatedResponse } from '@/types'

export default function AnnouncementsPage() {
  const { t } = useTranslation(['announcement', 'common', 'errors'])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ title: '', content: '', targetRole: '' })
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['announcements'],
    queryFn: () => announcementService.list({ page: 1 }),
  })
  const announcements = (data?.data as PaginatedResponse<Announcement>)?.data ?? []

  const createMutation = useMutation({
    mutationFn: () => announcementService.create({ title: form.title, content: form.content, targetRole: form.targetRole || null }),
    onSuccess: () => {
      toast.success(t('announcement_published'))
      qc.invalidateQueries({ queryKey: ['announcements'] })
      setOpen(false)
      setForm({ title: '', content: '', targetRole: '' })
    },
    onError: (err: unknown) => toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('errors:failed')),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Bell className="h-6 w-6 text-slate-500" />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t('announcements')}</h1>
            <p className="text-sm text-slate-500">{t('community_notices')}</p>
          </div>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> {t('new_announcement')}</Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : (
        <div className="space-y-3">
          {announcements.length === 0 && <div className="text-center py-16 text-slate-400">{t('no_announcements')}</div>}
          {announcements.map(a => (
            <Card key={a.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-slate-900">{a.title}</h3>
                      {!a.is_read && <span className="h-2 w-2 rounded-full bg-blue-500 flex-shrink: 0" />}
                    </div>
                    <p className="text-sm text-slate-600 line-clamp-2">{a.content}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-slate-400">{formatDate(a.created_at)} · {a.created_by.fullName}</span>
                      {a.target_role && <Badge variant="secondary" className="capitalize">{t(a.target_role)}</Badge>}
                      <span className="flex items-center gap-1 text-xs text-slate-400"><Eye className="h-3 w-3" /> {a.read_count}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogHeader><DialogTitle>{t('new_announcement')}</DialogTitle><DialogClose onClose={() => setOpen(false)} /></DialogHeader>
        <DialogContent>
          <div className="space-y-4">
            <div><Label>{t('title')}</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder={t('title_placeholder')} /></div>
            <div><Label>{t('content')}</Label><Textarea rows={4} value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} placeholder={t('content_placeholder')} /></div>
            <div>
              <Label>{t('target_audience')}</Label>
              <Select value={form.targetRole} onChange={e => setForm(p => ({ ...p, targetRole: e.target.value }))}>
                <option value="">{t('everyone')}</option>
                <option value="admin">{t('admin')}</option>
                <option value="finance">{t('finance')}</option>
                <option value="imam">{t('imam')}</option>
                <option value="member">{t('member')}</option>
              </Select>
            </div>
            <Button className="w-full" loading={createMutation.isPending} onClick={() => createMutation.mutate()}>{t('publish_announcement')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
