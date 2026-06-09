import { useQuery } from '@tanstack/react-query'
import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { donationService } from '@/api/services'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Donation, PaginatedResponse } from '@/types'

export default function DonationsPage() {
  const { t } = useTranslation(['donation', 'common'])
  const { data, isLoading } = useQuery({
    queryKey: ['donations-public'],
    queryFn: () => donationService.list({ limit: 50 }),
  })

  const donations = (data?.data as PaginatedResponse<Donation>)?.data ?? []

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Heart className="h-6 w-6 text-rose-500" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('donation_ledger')}</h1>
          <p className="text-sm text-slate-500">{t('recent_contributions')}</p>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle>{t('all_donations')}</CardTitle></CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('common:name')}</TableHead>
                  <TableHead>{t('common:purpose')}</TableHead>
                  <TableHead>{t('common:amount')}</TableHead>
                  <TableHead>{t('common:method')}</TableHead>
                  <TableHead>{t('common:status')}</TableHead>
                  <TableHead>{t('common:date')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {donations.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center text-slate-400 py-8">{t('no_donations_yet')}</TableCell></TableRow>
                )}
                {donations.map(d => (
                  <TableRow key={d.id}>
                    <TableCell className="font-medium">{d.donor_name ?? t('common:anonymous')}</TableCell>
                    <TableCell className="text-slate-600 max-w-48 truncate">{d.purpose}</TableCell>
                    <TableCell className="font-semibold text-emerald-700">{formatCurrency(d.amount)}</TableCell>
                    <TableCell className="uppercase text-xs text-slate-500">{d.payment_method}</TableCell>
                    <TableCell>
                      <Badge variant={d.status === 'paid' ? 'success' : d.status === 'failed' ? 'destructive' : 'warning'}>
                        {t(d.status)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-500 text-xs">{formatDate(d.created_at)}</TableCell>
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
