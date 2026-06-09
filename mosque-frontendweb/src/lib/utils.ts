import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: string | number) {
  return `৳${Number(amount).toLocaleString('en-BD', { minimumFractionDigits: 2 })}`
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-BD', { year: 'numeric', month: 'short', day: 'numeric' })
}

export const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December']
