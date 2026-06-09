import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Utensils, CheckCircle, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { foodService } from '@/api/services'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/utils'
import type { FoodSchedule } from '@/types'

const MEAL_ICON: Record<string, string> = { breakfast: '🌅', lunch: '☀️', dinner: '🌙' }

export default function FoodSchedulePage() {
  const { t } = useTranslation(['foodSchedule', 'common', 'errors'])
  const [selected, setSelected] = useState<FoodSchedule | null>(null)
  const [method, setMethod] = useState('bkash')
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['food-schedules'],
    queryFn: () => foodService.list(),
  })
  const schedules: FoodSchedule[] = (data?.data as FoodSchedule[]) ?? []

  const bookMutation = useMutation({
    mutationFn: () => foodService.book(selected!.id, method),
    onSuccess: () => {
      toast.success(t('booking_confirmed'))
      qc.invalidateQueries({ queryKey: ['food-schedules'] })
      setSelected(null)
    },
    onError: (err: unknown) => toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('errors:booking_failed')),
  })

  const canBook = (s: FoodSchedule) => s.status === 'pending' && !s.sponsor

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Utensils className="h-6 w-6 text-amber-500" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('food_schedule')}</h1>
          <p className="text-sm text-slate-500">{t('sponsor_subtitle')}</p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-20 w-full" />)}</div>
      ) : schedules.length === 0 ? (
        <div className="text-center py-16 text-slate-400">{t('no_upcoming_schedules')}</div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {schedules.map(s => (
            <Card key={s.id} className={canBook(s) ? 'border-amber-200 bg-amber-50' : ''}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="font-semibold text-slate-800">{MEAL_ICON[s.meal_type]} {t(s.meal_type)}</p>
                    <p className="text-sm text-slate-500">{formatDate(s.scheduled_date)}</p>
                  </div>
                  <Badge variant={s.status === 'confirmed' ? 'success' : s.status === 'cancelled' ? 'destructive' : 'warning'}>
                    {t(s.status)}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400 mb-3">{t('imam')}: {s.imam.fullName}</p>
                {s.sponsor ? (
                  <div className="flex items-center gap-1 text-xs text-green-600">
                    <CheckCircle className="h-3 w-3" /> {t('sponsored_by', { name: s.sponsor.fullName })}
                  </div>
                ) : canBook(s) ? (
                  <Button size="sm" onClick={() => setSelected(s)} className="w-full">{t('sponsor_this_meal')}</Button>
                ) : (
                  <div className="flex items-center gap-1 text-xs text-slate-400"><Clock className="h-3 w-3" /> {t('available')}</div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selected} onClose={() => setSelected(null)}>
        <DialogHeader>
          <DialogTitle>{t('sponsor_dialog_title', { mealType: selected ? t(selected.meal_type) : '', date: selected ? formatDate(selected.scheduled_date) : '' })}</DialogTitle>
          <DialogClose onClose={() => setSelected(null)} />
        </DialogHeader>
        <DialogContent>
          <p className="text-sm text-slate-500 mb-4">{t('payment_info')}</p>
          <div className="space-y-4">
            <div>
              <Label>{t('common:payment_method')}</Label>
              <Select value={method} onChange={e => setMethod(e.target.value)}>
                <option value="bkash">{t('bkash')}</option>
                <option value="nagad">{t('nagad')}</option>
              </Select>
            </div>
            <Button className="w-full" loading={bookMutation.isPending} onClick={() => bookMutation.mutate()}>{t('confirm_sponsorship')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
