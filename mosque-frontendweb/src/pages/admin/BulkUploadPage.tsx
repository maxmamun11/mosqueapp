import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Upload, Download, CheckCircle, XCircle, SkipForward } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import api from '@/api/axios'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

interface RowDetail {
  row: number
  fullName?: string
  email?: string
  status: 'created' | 'skipped' | 'failed'
  reason?: string
}

interface UploadResult {
  summary: {
    total_rows: number
    created: number
    skipped: number
    failed: number
    year: number
    default_password: string
    note: string
  }
  details: RowDetail[]
}

const CSV_TEMPLATE = `fullName,phone,email,address,monthlyAmount
Md. Rahim Uddin,+8801712345678,rahim.uddin@example.com,"House 12, Dhanmondi, Dhaka",1000
Farhana Akter,+8801987654321,farhana.akter@example.com,"23/A, Mohammadpur, Dhaka",1500`

function downloadTemplate() {
  const blob = new Blob([CSV_TEMPLATE], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'members_template.csv'
  a.click()
  URL.revokeObjectURL(url)
}

const statusIcon = {
  created: <CheckCircle className="h-4 w-4 text-green-600" />,
  skipped: <SkipForward className="h-4 w-4 text-amber-500" />,
  failed: <XCircle className="h-4 w-4 text-red-500" />,
}
const statusVariant: Record<string, 'success' | 'warning' | 'destructive'> = { created: 'success', skipped: 'warning', failed: 'destructive' }

export default function BulkUploadPage() {
  const { t } = useTranslation(['user', 'common'])
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [year, setYear] = useState(String(new Date().getFullYear()))
  const [result, setResult] = useState<UploadResult | null>(null)

  const uploadMutation = useMutation({
    mutationFn: () => {
      const fd = new FormData()
      fd.append('file', file!)
      fd.append('year', year)
      return api.post('/admin/bulk-upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    },
    onSuccess: (res) => {
      const data = res.data as UploadResult
      setResult(data)
      toast.success(t('upload_done', { created: data.summary.created, skipped: data.summary.skipped, failed: data.summary.failed }))
    },
    onError: (err: unknown) => {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('upload_failed'))
    },
  })

  const csvColumns = [
    ['fullName',      t('common:required'), t('col_fullname')],
    ['email',         t('common:required'), t('col_email')],
    ['phone',         t('common:required'), t('col_phone')],
    ['address',       t('common:optional'), t('col_address')],
    ['monthlyAmount', t('common:required'), t('col_monthly_amount')],
  ]

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">{t('bulk_upload')}</h1>
        <p className="text-sm text-slate-500">{t('bulk_upload_desc')}</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('upload_csv')}</CardTitle>
            <CardDescription>{t('max_size_note')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>{t('csv_file')}</Label>
              <div
                className="mt-1 border-2 border-dashed border-slate-300 rounded-lg p-6 text-center cursor-pointer hover:border-slate-400 transition-colors"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                {file ? (
                  <p className="text-sm font-medium text-slate-700">{file.name} <span className="text-slate-400">({(file.size / 1024).toFixed(1)} KB)</span></p>
                ) : (
                  <p className="text-sm text-slate-400">{t('click_to_choose')}</p>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={e => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>

            <div>
              <Label>{t('year_for_dues')}</Label>
              <Input type="number" value={year} onChange={e => setYear(e.target.value)} min="2020" max="2100" />
            </div>

            <Button
              className="w-full"
              disabled={!file}
              loading={uploadMutation.isPending}
              onClick={() => uploadMutation.mutate()}
            >
              <Upload className="h-4 w-4" /> {t('upload_import')}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('csv_format')}</CardTitle>
            <CardDescription>{t('csv_format_desc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm mb-4">
              {csvColumns.map(([field, req, desc]) => (
                <div key={field} className="flex items-start gap-2">
                  <code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded font-mono text-slate-700 w-32 shrink-0">{field}</code>
                  <Badge variant={req === t('common:required') ? 'default' : 'secondary'} className="text-xs shrink-0">{req}</Badge>
                  <span className="text-slate-500">{desc}</span>
                </div>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="h-4 w-4" /> Download Template
            </Button>
            <p className="text-xs text-slate-400 mt-3">{t('default_password_note')} <code className="bg-slate-100 px-1 rounded">Member@123</code></p>
          </CardContent>
        </Card>
      </div>

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: t('total_rows'), value: result.summary.total_rows, color: 'bg-slate-50 border-slate-200' },
              { label: t('created'),    value: result.summary.created,    color: 'bg-green-50 border-green-200' },
              { label: t('skipped'),    value: result.summary.skipped,    color: 'bg-amber-50 border-amber-200' },
              { label: t('failed'),     value: result.summary.failed,     color: 'bg-red-50 border-red-200' },
            ].map(s => (
              <div key={s.label} className={`border rounded-xl p-4 text-center ${s.color}`}>
                <p className="text-2xl font-bold text-slate-900">{s.value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">{t('row_details_title', { year: result.summary.year })}</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">{t('common:row')}</TableHead>
                    <TableHead>{t('common:name')}</TableHead>
                    <TableHead>{t('common:email')}</TableHead>
                    <TableHead>{t('common:status')}</TableHead>
                    <TableHead>{t('common:reason')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.details.map(d => (
                    <TableRow key={d.row}>
                      <TableCell className="text-slate-400 text-xs">{d.row}</TableCell>
                      <TableCell className="text-sm font-medium">{d.fullName ?? '—'}</TableCell>
                      <TableCell className="text-sm text-slate-500">{d.email ?? '—'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {statusIcon[d.status]}
                          <Badge variant={statusVariant[d.status]}>{t(d.status)}</Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-slate-400">{d.reason ?? '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
