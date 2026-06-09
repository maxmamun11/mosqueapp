import { createContext, useContext, useState } from 'react'
import { cn } from '@/lib/utils'

const TabsCtx = createContext<{ active: string; set: (v: string) => void }>({ active: '', set: () => {} })

export function Tabs({ defaultValue, children, className }: { defaultValue: string; children: React.ReactNode; className?: string }) {
  const [active, set] = useState(defaultValue)
  return <TabsCtx.Provider value={{ active, set }}><div className={cn('', className)}>{children}</div></TabsCtx.Provider>
}

export function TabsList({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex gap-1 rounded-lg bg-slate-100 p-1 w-fit', className)} {...props} />
}

export function TabsTrigger({ value, children, className }: { value: string; children: React.ReactNode; className?: string }) {
  const { active, set } = useContext(TabsCtx)
  return (
    <button
      onClick={() => set(value)}
      className={cn('px-3 py-1.5 text-sm font-medium rounded-md transition-colors', active === value ? 'bg-white shadow text-slate-900' : 'text-slate-600 hover:text-slate-900', className)}
    >
      {children}
    </button>
  )
}

export function TabsContent({ value, children, className }: { value: string; children: React.ReactNode; className?: string }) {
  const { active } = useContext(TabsCtx)
  if (active !== value) return null
  return <div className={cn('mt-4', className)}>{children}</div>
}
