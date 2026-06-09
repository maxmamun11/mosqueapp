import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { adminService } from '@/api/services'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils'
import type { DashboardData } from '@/types'

function Metric({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card>
      <CardContent className="p-5">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide mb-1">{label}</p>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </CardContent>
    </Card>
  )
}

export default function AdminDashboardPage() {
  const { t } = useTranslation()
  const { data, isLoading } = useQuery({ queryKey: ['admin-dashboard'], queryFn: () => adminService.dashboard() })
  const d = data?.data as DashboardData | undefined

  if (isLoading) return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('admin_dashboard')}</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
    </div>
  )

  if (!d) return null

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{t('admin_dashboard')}</h1>
        <p className="text-xs text-slate-400">{t('as_of', { date: new Date(d.generated_at).toLocaleString() })}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Metric label={t('donations_this_month')} value={d.donations.this_month_count} sub={formatCurrency(d.donations.this_month_total)} />
        <Metric label={t('finance_net')} value={formatCurrency(d.finance.this_month_net)} sub={t('inc_amount', { amount: formatCurrency(d.finance.this_month_income) })} />
        <Metric label={t('pending_food_slots')} value={d.food_schedules.pending_from_today} sub={t('from_today')} />
        <Metric label={t('unconfirmed_salaries')} value={d.salaries.unconfirmed_count} sub={t('awaiting_imam')} />
        <Metric label={t('total_users')} value={d.users.total} sub={t('admin_count', { count: d.users.by_role['admin'] ?? 0 })} />
        <Metric label={t('monthly_paid')} value={d.monthly_donors.current_month.paid} sub={t('unpaid_count', { count: d.monthly_donors.current_month.unpaid })} />
        <Metric label={t('income_transactions')} value={d.finance.income_tx_count} sub={t('from_today')} />
        <Metric label={t('expense_transactions')} value={d.finance.expense_tx_count} sub={t('from_today')} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">{t('top_donors_this_month')}</CardTitle></CardHeader>
          <CardContent>
            {d.top_donors_this_month.length === 0 ? <p className="text-sm text-slate-400">{t('no_paid_donations_yet')}</p> : (
              <div className="space-y-2">
                {d.top_donors_this_month.map((donor, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm text-slate-700">{i + 1}. {donor.donor_name ?? t('anonymous')}</span>
                    <span className="font-semibold text-emerald-700 text-sm">{formatCurrency(donor.total)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">{t('users_by_role')}</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(d.users.by_role).map(([role, count]) => (
                <div key={role} className="flex items-center justify-between">
                  <Badge variant="secondary" className="capitalize">{role}</Badge>
                  <span className="font-semibold text-slate-800">{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="text-base">{t('recent_activity')}</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {d.recent_activity.length === 0 ? <p className="text-sm text-slate-400">{t('no_activity_yet')}</p> : d.recent_activity.map(log => (
                <div key={log.id} className="flex items-center gap-3 text-sm">
                  <Badge variant={log.action === 'CREATE' ? 'success' : log.action === 'DELETE' ? 'destructive' : 'warning'} className="w-16 justify-center">{log.action}</Badge>
                  <span className="text-slate-600 flex-1">{log.tableName} {log.recordId ? `(${log.recordId.slice(0, 8)}…)` : ''}</span>
                  <span className="text-xs text-slate-400">{log.user?.fullName ?? t('system')}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
