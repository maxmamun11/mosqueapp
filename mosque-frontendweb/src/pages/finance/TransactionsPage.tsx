import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { transactionService } from '@/api/services'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Transaction, PaginatedResponse } from '@/types'

export default function TransactionsPage() {
  const { t } = useTranslation(['finance', 'common', 'errors'])
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState({ type: '', from: '', to: '' })
  const [form, setForm] = useState({ type: 'income', category: '', amount: '', description: '', transactionDate: new Date().toISOString().slice(0, 10) })
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['transactions-list', filter],
    queryFn: () => transactionService.list({ type: filter.type || undefined, from: filter.from || undefined, to: filter.to || undefined, limit: 50 }),
  })
  const transactions = (data?.data as PaginatedResponse<Transaction>)?.data ?? []

  const createMutation = useMutation({
    mutationFn: () => transactionService.create({ type: form.type, category: form.category, amount: Number(form.amount), description: form.description || undefined, transactionDate: form.transactionDate }),
    onSuccess: () => {
      toast.success(t('transaction_recorded'))
      qc.invalidateQueries({ queryKey: ['transactions-list'] })
      qc.invalidateQueries({ queryKey: ['finance-summary'] })
      setOpen(false)
    },
    onError: (err: unknown) => toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('errors:failed')),
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('transactions')}</h1>
          <p className="text-sm text-slate-500">{t('income_expense_records')}</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> {t('add_transaction')}</Button>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <Select className="w-36" value={filter.type} onChange={e => setFilter(p => ({ ...p, type: e.target.value }))}>
          <option value="">{t('all_types')}</option>
          <option value="income">{t('income')}</option>
          <option value="expense">{t('expense')}</option>
        </Select>
        <Input type="date" className="w-40" value={filter.from} onChange={e => setFilter(p => ({ ...p, from: e.target.value }))} />
        <Input type="date" className="w-40" value={filter.to} onChange={e => setFilter(p => ({ ...p, to: e.target.value }))} />
        <Button variant="outline" size="sm" onClick={() => setFilter({ type: '', from: '', to: '' })}>{t('common:clear')}</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? <div className="p-6 space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('common:date')}</TableHead>
                  <TableHead>{t('common:type')}</TableHead>
                  <TableHead>{t('common:category')}</TableHead>
                  <TableHead>{t('common:description')}</TableHead>
                  <TableHead>{t('common:amount')}</TableHead>
                  <TableHead>{t('common:by')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-slate-400 py-8">{t('no_transactions')}</TableCell></TableRow>}
                {transactions.map(tx => (
                  <TableRow key={tx.id}>
                    <TableCell className="text-sm text-slate-500">{formatDate(tx.transaction_date)}</TableCell>
                    <TableCell><Badge variant={tx.type === 'income' ? 'success' : 'destructive'}>{t(tx.type)}</Badge></TableCell>
                    <TableCell className="font-medium">{tx.category}</TableCell>
                    <TableCell className="text-sm text-slate-400 max-w-32 truncate">{tx.description ?? '—'}</TableCell>
                    <TableCell className={`font-semibold ${tx.type === 'income' ? 'text-green-700' : 'text-red-700'}`}>{formatCurrency(tx.amount)}</TableCell>
                    <TableCell className="text-xs text-slate-400">{tx.recorded_by.fullName}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onClose={() => setOpen(false)}>
        <DialogHeader><DialogTitle>{t('new_transaction')}</DialogTitle><DialogClose onClose={() => setOpen(false)} /></DialogHeader>
        <DialogContent>
          <div className="space-y-4">
            <div>
              <Label>{t('common:type')}</Label>
              <Select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
                <option value="income">{t('income')}</option>
                <option value="expense">{t('expense')}</option>
              </Select>
            </div>
            <div><Label>{t('common:category')}</Label><Input value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} placeholder={t('category_placeholder')} /></div>
            <div><Label>{t('amount_bdt')}</Label><Input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} /></div>
            <div><Label>{t('common:date')}</Label><Input type="date" value={form.transactionDate} onChange={e => setForm(p => ({ ...p, transactionDate: e.target.value }))} /></div>
            <div><Label>{t('description_optional')}</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></div>
            <Button className="w-full" loading={createMutation.isPending} onClick={() => createMutation.mutate()}>{t('save_transaction')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
