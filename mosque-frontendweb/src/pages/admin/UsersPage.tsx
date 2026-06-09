import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { userService } from '@/api/services'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate } from '@/lib/utils'
import type { User, PaginatedResponse } from '@/types'

export default function UsersPage() {
  const { t } = useTranslation(['user', 'common'])
  const [search, setSearch] = useState('')
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({ queryKey: ['users-all'], queryFn: () => userService.list({ limit: 100 }) })
  const users = ((data?.data as PaginatedResponse<User>)?.data ?? [])
    .filter(u => !search || u.full_name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => userService.updateRole(id, role),
    onSuccess: () => { toast.success(t('role_updated')); qc.invalidateQueries({ queryKey: ['users-all'] }) },
    onError: () => toast.error(t('failed_update_role')),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => userService.delete(id),
    onSuccess: () => { toast.success(t('user_removed')); qc.invalidateQueries({ queryKey: ['users-all'] }) },
    onError: () => toast.error(t('failed_delete')),
  })

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{t('user_management')}</h1>
        <p className="text-sm text-slate-500">{t('manage_roles')}</p>
      </div>

      <div className="flex items-center gap-2 mb-4">
        <Search className="h-4 w-4 text-slate-400" />
        <Input placeholder={t('search_placeholder')} value={search} onChange={e => setSearch(e.target.value)} className="max-w-sm" />
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? <div className="p-6 space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('common:name')}</TableHead>
                  <TableHead>{t('common:email')}</TableHead>
                  <TableHead>{t('common:role')}</TableHead>
                  <TableHead>{t('common:joined')}</TableHead>
                  <TableHead>{t('common:actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-slate-400 py-8">{t('no_users_found')}</TableCell></TableRow>}
                {users.map(u => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.full_name}</TableCell>
                    <TableCell className="text-sm text-slate-500">{u.email}</TableCell>
                    <TableCell>
                      <Select
                        className="h-7 text-xs w-28"
                        value={u.role}
                        onChange={e => roleMutation.mutate({ id: u.id, role: e.target.value })}
                      >
                        {(['admin','finance','imam','member','guest'] as const).map(r => (
                          <option key={r} value={r}>{t(r)}</option>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell className="text-xs text-slate-400">{formatDate(u.created_at)}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={() => { if (confirm(t('delete_confirm', { name: u.full_name }))) deleteMutation.mutate(u.id) }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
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
