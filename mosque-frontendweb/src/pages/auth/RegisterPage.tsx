import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useTranslation } from 'react-i18next'
import { authService } from '@/api/services'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default function RegisterPage() {
  const { t } = useTranslation()
  const [form, setForm] = useState({ full_name: '', email: '', password: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  function set(field: string, value: string) {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      await authService.register({ full_name: form.full_name, email: form.email, password: form.password, phone: form.phone || undefined })
      toast.success(t('account_created'))
      navigate('/login')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? t('registration_failed', { ns: 'errors' })
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="text-4xl mb-2">🕌</div>
          <CardTitle>{t('create_account')}</CardTitle>
          <CardDescription>{t('join_community')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>{t('full_name')}</Label>
              <Input value={form.full_name} onChange={e => set('full_name', e.target.value)} placeholder="Abdullah Al Mamun" required />
            </div>
            <div>
              <Label>{t('email')}</Label>
              <Input type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="you@example.com" required />
            </div>
            <div>
              <Label>{t('password')}</Label>
              <Input type="password" value={form.password} onChange={e => set('password', e.target.value)} placeholder={t('password_placeholder')} required minLength={6} />
            </div>
            <div>
              <Label>{t('phone')} ({t('optional')})</Label>
              <Input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+880 1700 000000" />
            </div>
            <Button type="submit" className="w-full" loading={loading}>{t('create_account')}</Button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">
            {t('already_have_account')}{' '}
            <Link to="/login" className="text-slate-900 font-medium hover:underline">{t('sign_in')}</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
