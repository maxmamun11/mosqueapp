import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, CheckCircle, Clock, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { monthlyService } from '@/api/services'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils'

interface MonthItem {
  month: number
  month_name: string
  status: 'paid' | 'unpaid' | 'advance'
  amount: string | null
  payment_date: string | null
  donation_id: string | null
}

interface CalendarResponse {
  year: number
  calendar: MonthItem[]
}

const STATUS = {
  paid:    { card: 'bg-green-50 border-green-200', badge: 'success'     as const, icon: <CheckCircle className="h-4 w-4 text-green-500" /> },
  advance: { card: 'bg-blue-50 border-blue-200',   badge: 'default'     as const, icon: <Clock className="h-4 w-4 text-blue-500" /> },
  unpaid:  { card: 'bg-red-50 border-red-200',     badge: 'destructive' as const, icon: <AlertCircle className="h-4 w-4 text-red-400" /> },
}

export default function MonthlyDonorPage() {
  const { t, i18n } = useTranslation(['monthlyDonor', 'common', 'errors'])
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const [selected, setSelected] = useState<MonthItem | null>(null)
  const [payMethod, setPayMethod] = useState('bkash')
  const [payAmount, setPayAmount] = useState('')
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['monthly-status', year],
    queryFn: () => monthlyService.myYear(year),
    select: (res) => res.data as CalendarResponse,
  })

  const calendar: MonthItem[] = data?.calendar ?? []

  const paid    = calendar.filter(m => m.status === 'paid').length
  const advance = calendar.filter(m => m.status === 'advance').length
  const unpaid  = calendar.filter(m => m.status === 'unpaid').length
  const totalPaid = calendar
    .filter(m => m.status === 'paid' || m.status === 'advance')
    .reduce((sum, m) => sum + Number(m.amount ?? 0), 0)

  function getMonthName(month: number) {
    return t(`common:months.${month}`)
  }

  function openPay(m: MonthItem) {
    setSelected(m)
    setPayAmount(m.amount ?? '500')
    setPayMethod('bkash')
  }

  const payMutation = useMutation({
    mutationFn: () => monthlyService.pay({
      year,
      month: selected!.month,
      amount: Number(payAmount),
      paymentMethod: payMethod,
    }),
    onSuccess: () => {
      toast.success(t('dues_paid_success', { month: getMonthName(selected!.month) }))
      qc.invalidateQueries({ queryKey: ['monthly-status'] })
      setSelected(null)
    },
    onError: (err: unknown) => {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('errors:payment_failed'))
    },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('monthly_dues')}</h1>
          <p className="text-sm text-slate-500">{t('your_calendar')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setYear(y => y - 1)} disabled={year <= 2020}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="font-semibold text-slate-900 w-12 text-center">{year}</span>
          <Button variant="outline" size="icon" onClick={() => setYear(y => y + 1)} disabled={year >= currentYear + 1}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!isLoading && calendar.length > 0 && (
        <div className="grid grid-cols-4 gap-3 mb-6">
          {[
            { label: t('paid'),       value: paid,                   color: 'bg-green-50 border-green-200 text-green-700' },
            { label: t('advance'),    value: advance,                color: 'bg-blue-50 border-blue-200 text-blue-700' },
            { label: t('unpaid'),     value: unpaid,                 color: 'bg-red-50 border-red-200 text-red-700' },
            { label: t('total_paid'), value: formatCurrency(totalPaid), color: 'bg-slate-50 border-slate-200 text-slate-700' },
          ].map(s => (
            <div key={s.label} className={`border rounded-xl p-3 text-center ${s.color}`}>
              <p className="text-lg font-bold">{s.value}</p>
              <p className="text-xs mt-0.5 opacity-70">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : calendar.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <p className="text-lg font-medium">{t('no_records_for_year', { year })}</p>
          <p className="text-sm mt-1">{t('no_records_description')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {calendar.map(m => {
            const s = STATUS[m.status]
            const isCurrentMonth = year === currentYear && m.month === new Date().getMonth() + 1
            return (
              <div
                key={m.month}
                className={`border-2 rounded-xl p-4 flex flex-col gap-2 transition-shadow hover:shadow-md ${s.card} ${isCurrentMonth ? 'ring-2 ring-slate-400 ring-offset-1' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-800 text-sm">{getMonthName(m.month)}</p>
                  {s.icon}
                </div>

                {m.amount ? (
                  <p className="text-base font-bold text-slate-900">{formatCurrency(m.amount)}</p>
                ) : (
                  <p className="text-sm text-slate-400 italic">{t('no_amount_set')}</p>
                )}

                <Badge variant={s.badge} className="w-fit capitalize text-xs">{t(m.status)}</Badge>

                {m.payment_date && (
                  <p className="text-xs text-slate-400">
                    {new Date(m.payment_date).toLocaleDateString(i18n.language === 'bn' ? 'bn-BD' : 'en-BD', { day: 'numeric', month: 'short' })}
                  </p>
                )}

                {m.status === 'unpaid' && (
                  <Button size="sm" className="mt-auto" onClick={() => openPay(m)}>
                    {t('pay_now')}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={!!selected} onClose={() => setSelected(null)}>
        <DialogHeader>
          <DialogTitle>
            {t('pay_dues_title', { month: selected ? getMonthName(selected.month) : '', year })}
          </DialogTitle>
          <DialogClose onClose={() => setSelected(null)} />
        </DialogHeader>
        <DialogContent>
          <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              {t('monthly_dues_for')} <span className="font-semibold">{selected ? getMonthName(selected.month) : ''} {year}</span>
            </div>
            <div>
              <Label>{t('amount_bdt')}</Label>
              <Input
                type="number"
                min="1"
                step="0.01"
                value={payAmount}
                onChange={e => setPayAmount(e.target.value)}
              />
            </div>
            <div>
              <Label>{t('common:payment_method')}</Label>
              <Select value={payMethod} onChange={e => setPayMethod(e.target.value)}>
                <option value="bkash">{t('bkash')}</option>
                <option value="nagad">{t('nagad')}</option>
                <option value="cash">{t('cash')}</option>
                <option value="bank">{t('bank')}</option>
              </Select>
            </div>
            <Button
              className="w-full"
              loading={payMutation.isPending}
              disabled={!payAmount || Number(payAmount) <= 0}
              onClick={() => payMutation.mutate()}
            >
              {t('confirm_payment')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
