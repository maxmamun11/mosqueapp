import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileSearch } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { adminService } from '@/api/services'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/utils'
import type { AuditLog, PaginatedResponse } from '@/types'

const actionVariant = (a: string) => a === 'CREATE' ? 'success' : a === 'DELETE' ? 'destructive' : 'warning'

export default function AuditLogsPage() {
  const { t } = useTranslation()
  const [filter, setFilter] = useState({ tableName: '', action: '', from: '', to: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', filter],
    queryFn: () => adminService.auditLogs({ tableName: filter.tableName || undefined, action: filter.action || undefined, limit: 50 }),
  })
  const logs = (data?.data as PaginatedResponse<AuditLog>)?.data ?? []

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <FileSearch className="h-6 w-6 text-slate-500" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('audit_logs')}</h1>
          <p className="text-sm text-slate-500">{t('all_system_activity')}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4">
        <Select className="w-40" value={filter.action} onChange={e => setFilter(p => ({ ...p, action: e.target.value }))}>
          <option value="">{t('all_actions')}</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
        </Select>
        <Input className="w-40" placeholder={t('table_name')} value={filter.tableName} onChange={e => setFilter(p => ({ ...p, tableName: e.target.value }))} />
        <Button variant="outline" size="sm" onClick={() => setFilter({ tableName: '', action: '', from: '', to: '' })}>{t('clear')}</Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? <div className="p-6 space-y-3">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('time')}</TableHead>
                  <TableHead>{t('user')}</TableHead>
                  <TableHead>{t('action')}</TableHead>
                  <TableHead>{t('table')}</TableHead>
                  <TableHead>{t('record_id')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-slate-400 py-8">{t('no_logs')}</TableCell></TableRow>}
                {logs.map(l => (
                  <TableRow key={l.id}>
                    <TableCell className="text-xs text-slate-400 whitespace-nowrap">{formatDate(l.created_at)}</TableCell>
                    <TableCell className="text-sm">{l.user ? `${l.user.fullName} (${l.user.role})` : t('system')}</TableCell>
                    <TableCell><Badge variant={actionVariant(l.action)}>{l.action}</Badge></TableCell>
                    <TableCell className="font-mono text-xs text-slate-600">{l.tableName}</TableCell>
                    <TableCell className="font-mono text-xs text-slate-400 truncate max-w-32">{l.recordId ?? '—'}</TableCell>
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
