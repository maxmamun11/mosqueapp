import { NavLink, useNavigate } from 'react-router-dom'
import { Home, Heart, Calendar, Utensils, BarChart2, ArrowRightLeft, DollarSign, Megaphone, Users, FileSearch, ShieldCheck, BookOpen, LogOut, Menu, X, UserSquare2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/store/authStore'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { cn } from '@/lib/utils'
import type { Role } from '@/types'

interface NavItem { labelKey: string; to: string; icon: React.ReactNode; roles: Role[] | 'all' }

const NAV: NavItem[] = [
  { labelKey: 'nav_home',            to: '/',                    icon: <Home className="h-4 w-4" />,          roles: 'all' },
  { labelKey: 'nav_donations',       to: '/donations',           icon: <Heart className="h-4 w-4" />,         roles: 'all' },
  { labelKey: 'nav_my_donations',    to: '/my-donations',        icon: <Heart className="h-4 w-4" />,         roles: ['admin','finance','imam','member'] },
  { labelKey: 'nav_monthly_dues',    to: '/monthly',             icon: <Calendar className="h-4 w-4" />,      roles: ['admin','finance','imam','member'] },
  { labelKey: 'nav_food_schedule',   to: '/food-schedule',       icon: <Utensils className="h-4 w-4" />,      roles: ['admin','finance','imam','member'] },
  { labelKey: 'nav_finance',         to: '/finance',             icon: <BarChart2 className="h-4 w-4" />,     roles: ['admin','finance'] },
  { labelKey: 'nav_transactions',    to: '/transactions',        icon: <ArrowRightLeft className="h-4 w-4" />,roles: ['admin','finance'] },
  { labelKey: 'nav_salary',          to: '/salary',              icon: <DollarSign className="h-4 w-4" />,    roles: ['admin','finance'] },
  { labelKey: 'nav_announcements',   to: '/announcements',       icon: <Megaphone className="h-4 w-4" />,     roles: ['admin','finance'] },
  { labelKey: 'nav_committee',       to: '/committee',           icon: <UserSquare2 className="h-4 w-4" />,   roles: 'all' },
  { labelKey: 'nav_imam_dashboard',  to: '/imam/dashboard',      icon: <BookOpen className="h-4 w-4" />,      roles: ['imam'] },
  { labelKey: 'nav_my_salary',       to: '/imam/salary',         icon: <DollarSign className="h-4 w-4" />,    roles: ['imam'] },
  { labelKey: 'nav_admin_dashboard', to: '/admin/dashboard',     icon: <ShieldCheck className="h-4 w-4" />,   roles: ['admin'] },
  { labelKey: 'nav_bulk_upload',     to: '/admin/bulk-upload',   icon: <FileSearch className="h-4 w-4" />,    roles: ['admin'] },
  { labelKey: 'nav_users',           to: '/admin/users',         icon: <Users className="h-4 w-4" />,         roles: ['admin'] },
  { labelKey: 'nav_audit_logs',      to: '/admin/audit-logs',    icon: <FileSearch className="h-4 w-4" />,    roles: ['admin'] },
]

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const { user, logout } = useAuthStore()
  const { t } = useTranslation()
  const navigate = useNavigate()

  const visible = NAV.filter(item =>
    item.roles === 'all' || (user && item.roles.includes(user.role as Role))
  )

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white w-64">
      <div className="flex items-center justify-between px-4 py-5 border-b border-slate-700">
        <div>
          <p className="font-bold text-lg">🕌 {t('app_name')}</p>
          {user && <p className="text-xs text-slate-400 capitalize">{user.role} · {user.full_name}</p>}
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-700 lg:hidden">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-0.5">
        {visible.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              cn('flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive ? 'bg-slate-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white')
            }
          >
            {item.icon}
            {t(item.labelKey)}
          </NavLink>
        ))}
      </nav>

      <div className="px-2 py-3 border-t border-slate-700 space-y-0.5">
        <LanguageSwitcher />
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
        >
          <LogOut className="h-4 w-4" />
          {t('logout')}
        </button>
      </div>
    </div>
  )
}

export function Sidebar() {
  const [open, setOpen] = useState(false)

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-40 p-2 rounded-lg bg-slate-900 text-white shadow-lg"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="relative z-10 h-full"><SidebarContent onClose={() => setOpen(false)} /></div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:flex h-screen sticky top-0 shrink-0">
        <SidebarContent />
      </div>
    </>
  )
}
