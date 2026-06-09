import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { donationService } from '@/api/services'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Donation } from '@/types'

export default function MyDonationsPage() {
  const { t } = useTranslation(['donation', 'common', 'errors'])
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ amount: '', purpose: '', paymentMethod: 'bkash' })
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['my-donations'],
    queryFn: () => donationService.my(),
  })
  const donations = (data?.data as Donation[]) ?? []

  const createMutation = useMutation({
    mutationFn: () => donationService.create({ amount: Number(form.amount), purpose: form.purpose, paymentMethod: form.paymentMethod }),
    onSuccess: () => {
      toast.success(t('donation_recorded'))
      qc.invalidateQueries({ queryKey: ['my-donations'] })
      setOpen(false)
      setForm({ amount: '', purpose: '', paymentMethod: 'bkash' })
    },
    onError: (err: unknown) => toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('errors:failed')),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('my_donations')}</h1>
          <p className="text-sm text-slate-500">{t('your_donation_history')}</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> {t('new_donation')}</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>{t('donation_history')}</CardTitle></CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('common:purpose')}</TableHead>
                  <TableHead>{t('common:amount')}</TableHead>
                  <TableHead>{t('common:method')}</TableHead>
                  <TableHead>{t('common:status')}</TableHead>
                  <TableHead>{t('common:date')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {donations.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-slate-400 py-8">{t('no_donations_yet')}</TableCell></TableRow>}
                {donations.map(d => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.purpose}</TableCell>
                    <TableCell className="text-emerald-700 font-semibold">{formatCurrency(d.amount)}</TableCell>
                    <TableCell className="uppercase text-xs text-slate-500">{d.payment_method}</TableCell>
                    <TableCell><Badge variant={d.status === 'paid' ? 'success' : d.status === 'failed' ? 'destructive' : 'warning'}>{t(d.status)}</Badge></TableCell>
                    <TableCell className="text-slate-500 text-xs">{formatDate(d.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogHeader>
          <DialogTitle>{t('new_donation')}</DialogTitle>
          <DialogClose onClose={() => setOpen(false)} />
        </DialogHeader>
        <DialogContent>
          <div className="space-y-4">
            <div><Label>{t('amount_bdt')}</Label><Input type="number" min="1" step="0.01" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="500.00" /></div>
            <div><Label>{t('common:purpose')}</Label><Input value={form.purpose} onChange={e => setForm(p => ({ ...p, purpose: e.target.value }))} placeholder={t('general_donation_placeholder')} /></div>
            <div>
              <Label>{t('common:payment_method')}</Label>
              <Select value={form.paymentMethod} onChange={e => setForm(p => ({ ...p, paymentMethod: e.target.value }))}>
                <option value="bkash">{t('bkash')}</option>
                <option value="nagad">{t('nagad')}</option>
                <option value="cash">{t('cash')}</option>
                <option value="bank">{t('bank')}</option>
              </Select>
            </div>
            <Button className="w-full" loading={createMutation.isPending} onClick={() => createMutation.mutate()}>{t('submit_donation')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
