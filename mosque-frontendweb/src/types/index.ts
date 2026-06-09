export type Role = 'admin' | 'finance' | 'imam' | 'member' | 'guest'

export interface User {
  id: string
  email: string
  full_name: string
  phone?: string | null
  address?: string | null
  role: Role
  created_at: string
}

export interface Donation {
  id: string
  donor_name: string | null
  amount: string
  purpose: string
  payment_method: string
  status: string
  created_at: string
}

export interface MonthStatus {
  month: number
  month_name: string
  year: number
  amount: string
  status: 'paid' | 'unpaid' | 'advance'
  payment_date: string | null
  donation_id: string | null
}

export interface FoodSchedule {
  id: string
  scheduled_date: string
  meal_type: 'breakfast' | 'lunch' | 'dinner'
  status: string
  notes: string | null
  imam: { id: string; fullName: string; email: string }
  sponsor: { id: string; fullName: string } | null
  donation_id: string | null
  created_at: string
}

export interface Transaction {
  id: string
  type: 'income' | 'expense'
  category: string
  amount: string
  description: string | null
  transaction_date: string
  receipt_url: string | null
  recorded_by: { id: string; fullName: string; email: string }
  created_at: string
}

export interface SalaryPayment {
  id: string
  month: number
  year: number
  base_amount: string
  deductions: string
  bonuses: string
  net_amount: string
  payment_date: string
  payment_method: string
  transaction_id: string | null
  status: 'pending' | 'paid' | 'confirmed_by_imam' | 'disputed'
  confirmed_by_imam_at: string | null
  imam: { id: string; fullName: string; email: string }
  recorded_by: { id: string; fullName: string }
  created_at: string
}

export interface Announcement {
  id: string
  title: string
  content: string
  target_role: Role | null
  is_read: boolean
  read_count: number
  created_at: string
  created_by: { id: string; fullName: string; role: string }
}

export interface AuditLog {
  id: string
  action: string
  tableName: string
  recordId: string | null
  oldData: unknown
  newData: unknown
  created_at: string
  user: { id: string; fullName: string; email: string; role: string } | null
}

export interface DashboardData {
  donations: { this_month_count: number; this_month_total: string }
  food_schedules: { pending_from_today: number }
  salaries: { unconfirmed_count: number }
  finance: { this_month_income: string; this_month_expense: string; this_month_net: string; income_tx_count: number; expense_tx_count: number }
  monthly_donors: { current_month: { paid: number; unpaid: number; advance: number } }
  users: { total: number; by_role: Record<string, number> }
  top_donors_this_month: Array<{ donor_name: string | null; total: string }>
  recent_activity: AuditLog[]
  generated_at: string
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: { total: number; page: number; limit: number; pages: number }
}
