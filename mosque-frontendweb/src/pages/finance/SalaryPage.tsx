import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { salaryService, userService } from '@/api/services'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { SalaryPayment, PaginatedResponse, User } from '@/types'

const statusVariant = (s: string) => s === 'confirmed_by_imam' ? 'success' : s === 'paid' ? 'default' : s === 'disputed' ? 'destructive' : 'warning'

export default function SalaryPage() {
  const { t } = useTranslation(['salary', 'common', 'errors'])
  const [open, setOpen] = useState(false)
  const year = new Date().getFullYear()
  const [form, setForm] = useState({ imamId: '', month: String(new Date().getMonth() + 1), year: String(year), baseAmount: '', deductions: '0', bonuses: '0', paymentDate: new Date().toISOString().slice(0, 10), paymentMethod: 'bank' })
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({ queryKey: ['salaries'], queryFn: () => salaryService.list() })
  const { data: usersData } = useQuery({ queryKey: ['users-list'], queryFn: () => userService.list({ limit: 100 }) })

  const salaries = (data?.data as PaginatedResponse<SalaryPayment>)?.data ?? []
  const imams = ((usersData?.data as { data: User[] })?.data ?? []).filter(u => u.role === 'imam')

  const createMutation = useMutation({
    mutationFn: () => salaryService.create({ imamId: form.imamId, month: Number(form.month), year: Number(form.year), baseAmount: Number(form.baseAmount), deductions: Number(form.deductions), bonuses: Number(form.bonuses), paymentDate: form.paymentDate, paymentMethod: form.paymentMethod }),
    onSuccess: () => { toast.success(t('salary_recorded')); qc.invalidateQueries({ queryKey: ['salaries'] }); setOpen(false) },
    onError: (err: unknown) => toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('errors:failed')),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('salary_management')}</h1>
          <p className="text-sm text-slate-500">{t('imam_salary_payments')}</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> {t('record_salary')}</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? <div className="p-6 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('imam')}</TableHead>
                  <TableHead>{t('common:period')}</TableHead>
                  <TableHead>{t('base')}</TableHead>
                  <TableHead>{t('net')}</TableHead>
                  <TableHead>{t('common:method')}</TableHead>
                  <TableHead>{t('common:status')}</TableHead>
                  <TableHead>{t('common:date')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salaries.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-slate-400 py-8">{t('no_salary_records')}</TableCell></TableRow>}
                {salaries.map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.imam.fullName}</TableCell>
                    <TableCell className="text-sm">{t(`common:months.${s.month}`)} {s.year}</TableCell>
                    <TableCell>{formatCurrency(s.base_amount)}</TableCell>
                    <TableCell className="font-semibold text-emerald-700">{formatCurrency(s.net_amount)}</TableCell>
                    <TableCell className="uppercase text-xs text-slate-500">{s.payment_method}</TableCell>
                    <TableCell><Badge variant={statusVariant(s.status)}>{t(s.status)}</Badge></TableCell>
                    <TableCell className="text-xs text-slate-400">{formatDate(s.payment_date)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onClose={() => setOpen(false)} className="max-w-lg">
        <DialogHeader><DialogTitle>{t('record_salary_payment')}</DialogTitle><DialogClose onClose={() => setOpen(false)} /></DialogHeader>
        <DialogContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>{t('imam')}</Label>
              <Select value={form.imamId} onChange={e => setForm(p => ({ ...p, imamId: e.target.value }))}>
                <option value="">{t('select_imam')}</option>
                {imams.map(u => <option key={u.id} value={u.id}>{u.full_name}</option>)}
              </Select>
            </div>
            <div>
              <Label>{t('common:month')}</Label>
              <Select value={form.month} onChange={e => setForm(p => ({ ...p, month: e.target.value }))}>
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                  <option key={m} value={String(m)}>{t(`common:months.${m}`)}</option>
                ))}
              </Select>
            </div>
            <div><Label>{t('common:year')}</Label><Input type="number" value={form.year} onChange={e => setForm(p => ({ ...p, year: e.target.value }))} /></div>
            <div><Label>{t('base_amount')}</Label><Input type="number" value={form.baseAmount} onChange={e => setForm(p => ({ ...p, baseAmount: e.target.value }))} /></div>
            <div><Label>{t('deductions')}</Label><Input type="number" value={form.deductions} onChange={e => setForm(p => ({ ...p, deductions: e.target.value }))} /></div>
            <div><Label>{t('bonuses')}</Label><Input type="number" value={form.bonuses} onChange={e => setForm(p => ({ ...p, bonuses: e.target.value }))} /></div>
            <div><Label>{t('payment_date')}</Label><Input type="date" value={form.paymentDate} onChange={e => setForm(p => ({ ...p, paymentDate: e.target.value }))} /></div>
            <div className="col-span-2">
              <Label>{t('common:payment_method')}</Label>
              <Select value={form.paymentMethod} onChange={e => setForm(p => ({ ...p, paymentMethod: e.target.value }))}>
                <option value="bank">{t('bank')}</option>
                <option value="bkash">{t('bkash')}</option>
                <option value="nagad">{t('nagad')}</option>
                <option value="cash">{t('cash')}</option>
              </Select>
            </div>
          </div>
          <Button className="w-full mt-4" loading={createMutation.isPending} onClick={() => createMutation.mutate()}>{t('record_payment')}</Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}
