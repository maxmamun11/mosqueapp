import { useQuery } from '@tanstack/react-query'
import { TrendingUp, TrendingDown, Minus, DollarSign } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { transactionService } from '@/api/services'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Transaction } from '@/types'

interface Summary { total_income: string; total_expense: string; net_balance: string; income_count: number; expense_count: number }

function StatCard({ title, value, subtitle, icon, color }: { title: string; value: string; subtitle: string; icon: React.ReactNode; color: string }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <div className={`p-2 rounded-lg ${color}`}>{icon}</div>
        </div>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        <p className="text-xs text-slate-400 mt-1">{subtitle}</p>
      </CardContent>
    </Card>
  )
}

export default function FinanceDashboardPage() {
  const { t } = useTranslation(['finance', 'common'])
  const { data: summaryData, isLoading: sLoading } = useQuery({
    queryKey: ['finance-summary'],
    queryFn: () => transactionService.summary(),
  })
  const { data: txData, isLoading: tLoading } = useQuery({
    queryKey: ['transactions', 1],
    queryFn: () => transactionService.list({ limit: 10 }),
  })

  const summary = summaryData?.data as Summary | undefined
  const transactions = ((txData?.data as { data: Transaction[] })?.data) ?? []

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{t('finance_dashboard')}</h1>
        <p className="text-sm text-slate-500">{t('this_month_overview')}</p>
      </div>

      {sLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : summary && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <StatCard title={t('total_income')} value={formatCurrency(summary.total_income)} subtitle={t('transactions_count', { count: summary.income_count })} icon={<TrendingUp className="h-4 w-4 text-green-600" />} color="bg-green-50" />
          <StatCard title={t('total_expense')} value={formatCurrency(summary.total_expense)} subtitle={t('transactions_count', { count: summary.expense_count })} icon={<TrendingDown className="h-4 w-4 text-red-600" />} color="bg-red-50" />
          <StatCard title={t('net_balance')} value={formatCurrency(summary.net_balance)} subtitle={t('income_minus_expense')} icon={<Minus className="h-4 w-4 text-slate-600" />} color={Number(summary.net_balance) >= 0 ? 'bg-blue-50' : 'bg-amber-50'} />
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <DollarSign className="h-5 w-5 text-slate-500" />
          <CardTitle>{t('recent_transactions')}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {tLoading ? (
            <div className="p-6 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {transactions.length === 0 && <p className="text-center text-slate-400 py-8">{t('common:no_transactions_yet')}</p>}
              {transactions.map(tx => (
                <div key={tx.id} className="flex items-center justify-between px-6 py-3">
                  <div>
                    <p className="font-medium text-slate-800 text-sm">{tx.category}</p>
                    <p className="text-xs text-slate-400">{formatDate(tx.transaction_date)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={tx.type === 'income' ? 'success' : 'destructive'}>{t(tx.type)}</Badge>
                    <p className={`font-semibold ${tx.type === 'income' ? 'text-green-700' : 'text-red-700'}`}>{formatCurrency(tx.amount)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
