import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/store/authStore'
import { foodService, salaryService } from '@/api/services'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/utils'
import type { FoodSchedule, SalaryPayment, PaginatedResponse } from '@/types'

const MEAL_ICON: Record<string, string> = { breakfast: '🌅', lunch: '☀️', dinner: '🌙' }

export default function ImamDashboardPage() {
  const { t, i18n } = useTranslation(['foodSchedule', 'salary', 'common'])
  const { user } = useAuthStore()
  const today = new Date().toISOString().slice(0, 10)

  const { data: scheduleData, isLoading: sLoading } = useQuery({
    queryKey: ['food-schedules'],
    queryFn: () => foodService.list(),
  })

  const { data: salaryData, isLoading: slLoading } = useQuery({
    queryKey: ['imam-salaries'],
    queryFn: () => salaryService.my(),
  })

  const schedules: FoodSchedule[] = (scheduleData?.data as FoodSchedule[]) ?? []
  const todaySchedules = schedules.filter(s => s.scheduled_date.startsWith(today) && s.imam.id === user?.id)
  const upcomingSchedules = schedules.filter(s => s.scheduled_date >= today && s.imam.id === user?.id).slice(0, 5)
  const salaries = (salaryData?.data as PaginatedResponse<SalaryPayment>)?.data ?? []
  const pendingSalary = salaries.find(s => s.status === 'paid')

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          {i18n.language.startsWith('bn') ? `আস-সালামু আলাইকুম, ${user?.full_name}` : `Assalamu Alaikum, ${user?.full_name}`}
        </h1>
        <p className="text-sm text-slate-500">
          {new Date().toLocaleDateString(i18n.language === 'bn' ? 'bn-BD' : 'en-BD', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {i18n.language.startsWith('bn') ? 'আজকের খাবার' : "Today's Meals"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sLoading ? <Skeleton className="h-20" /> : todaySchedules.length === 0 ? (
              <p className="text-sm text-slate-400">
                {i18n.language.startsWith('bn') ? 'আজকের জন্য কোনো খাবার নির্ধারিত নেই' : 'No meals scheduled for today'}
              </p>
            ) : (
              <div className="space-y-3">
                {todaySchedules.map(s => (
                  <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{MEAL_ICON[s.meal_type]}</span>
                      <div>
                        <p className="font-medium capitalize">{t(s.meal_type)}</p>
                        {s.sponsor && <p className="text-xs text-slate-500">{t('sponsored_by', { name: s.sponsor.fullName })}</p>}
                      </div>
                    </div>
                    <Badge variant={s.status === 'confirmed' ? 'success' : 'warning'}>{t(s.status)}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className={pendingSalary ? 'border-amber-300 bg-amber-50' : ''}>
          <CardHeader><CardTitle className="text-base">{t('salary:salary_status')}</CardTitle></CardHeader>
          <CardContent>
            {slLoading ? <Skeleton className="h-20" /> : !pendingSalary ? (
              <p className="text-sm text-slate-400">{t('salary:no_pending_confirmations')}</p>
            ) : (
              <div>
                <p className="text-sm font-medium text-amber-800 mb-1">
                  {t('salary:payment_received_for', { month: t(`common:months.${pendingSalary.month}`), year: pendingSalary.year })}
                </p>
                <p className="text-lg font-bold text-slate-900">BDT {pendingSalary.net_amount}</p>
                <p className="text-xs text-amber-600 mt-1">{t('salary:confirm_on_salary_page')}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              {i18n.language.startsWith('bn') ? 'আসন্ন সূচি' : 'Upcoming Schedule'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {sLoading ? <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div> : upcomingSchedules.length === 0 ? (
              <p className="text-sm text-slate-400">
                {i18n.language.startsWith('bn') ? 'কোনো আসন্ন নির্ধারিত খাবার নেই' : 'No upcoming scheduled meals'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingSchedules.map(s => (
                  <div key={s.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-2">
                      <span>{MEAL_ICON[s.meal_type]}</span>
                      <span className="font-medium capitalize text-sm">{t(s.meal_type)}</span>
                      <span className="text-xs text-slate-400">{formatDate(s.scheduled_date)}</span>
                    </div>
                    <Badge variant={s.status === 'confirmed' ? 'success' : 'warning'}>{t(s.status)}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
