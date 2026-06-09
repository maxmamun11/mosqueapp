import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CheckCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { salaryService } from '@/api/services'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { SalaryPayment, PaginatedResponse } from '@/types'

export default function ImamSalaryPage() {
  const { t } = useTranslation(['salary', 'common', 'errors'])
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['imam-salaries'], queryFn: () => salaryService.my() })
  const salaries = (data?.data as PaginatedResponse<SalaryPayment>)?.data ?? []

  const confirmMutation = useMutation({
    mutationFn: (id: string) => salaryService.confirm(id),
    onSuccess: () => { toast.success(t('receipt_confirmed')); qc.invalidateQueries({ queryKey: ['imam-salaries'] }) },
    onError: (err: unknown) => toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('errors:failed')),
  })

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{t('my_salary')}</h1>
        <p className="text-sm text-slate-500">{t('salary_history_subtitle')}</p>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? <div className="p-6 space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('common:period')}</TableHead>
                  <TableHead>{t('base')}</TableHead>
                  <TableHead>{t('deductions')}</TableHead>
                  <TableHead>{t('bonuses')}</TableHead>
                  <TableHead>{t('net')}</TableHead>
                  <TableHead>{t('common:status')}</TableHead>
                  <TableHead>{t('common:actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salaries.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-slate-400 py-8">{t('no_salary_records_yet')}</TableCell></TableRow>}
                {salaries.map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{t(`common:months.${s.month}`)} {s.year}</TableCell>
                    <TableCell>{formatCurrency(s.base_amount)}</TableCell>
                    <TableCell className="text-red-600">−{formatCurrency(s.deductions)}</TableCell>
                    <TableCell className="text-green-600">+{formatCurrency(s.bonuses)}</TableCell>
                    <TableCell className="font-bold text-emerald-700">{formatCurrency(s.net_amount)}</TableCell>
                    <TableCell>
                      <Badge variant={s.status === 'confirmed_by_imam' ? 'success' : s.status === 'paid' ? 'default' : 'warning'}>
                        {t(s.status)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {s.status === 'paid' && (
                        <Button size="sm" variant="outline" onClick={() => confirmMutation.mutate(s.id)} loading={confirmMutation.isPending}>
                          <CheckCircle className="h-3 w-3 mr-1" /> {t('confirm_receipt')}
                        </Button>
                      )}
                      {s.status === 'confirmed_by_imam' && (
                        <span className="text-xs text-slate-400">{s.confirmed_by_imam_at ? formatDate(s.confirmed_by_imam_at) : t('confirmed_by_imam')}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
