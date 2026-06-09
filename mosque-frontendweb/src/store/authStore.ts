import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from '@/types'

interface AuthStore {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  language: string
  login: (token: string, user: User) => void
  logout: () => void
  setLanguage: (lang: string) => void
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      language: 'en',
      login: (token, user) => set({ token, user, isAuthenticated: true }),
      logout: () => set({ token: null, user: null, isAuthenticated: false }),
      setLanguage: (lang) => set({ language: lang }),
    }),
    { name: 'mosque-auth' },
  ),
)
