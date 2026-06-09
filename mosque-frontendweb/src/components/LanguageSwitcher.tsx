import { useTranslation } from 'react-i18next'
import { Globe } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { userService } from '@/api/services'

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation()
  const { user, setLanguage } = useAuthStore()

  async function toggle() {
    const newLang = i18n.language.startsWith('bn') ? 'en' : 'bn'
    await i18n.changeLanguage(newLang)
    setLanguage(newLang)
    if (user) {
      try { await userService.updateLanguage(newLang) } catch { /* fire-and-forget */ }
    }
  }

  return (
    <button
      onClick={toggle}
      title={t('language')}
      className="flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
    >
      <Globe className="h-4 w-4 shrink-0" />
      <span>{i18n.language.startsWith('bn') ? 'English' : 'বাংলা'}</span>
    </button>
  )
}
