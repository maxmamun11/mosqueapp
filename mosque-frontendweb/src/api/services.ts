import api from './axios'

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authService = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  register: (data: { email: string; password: string; full_name: string; phone?: string }) => api.post('/auth/register', data),
}

// ── Donations ─────────────────────────────────────────────────────────────────
export const donationService = {
  list: (params?: { page?: number; limit?: number; status?: string }) => api.get('/donations', { params }),
  my: () => api.get('/donations/my'),
  create: (data: { amount: number; purpose: string; paymentMethod: string }) => api.post('/donations', data),
}

// ── Monthly Donor ─────────────────────────────────────────────────────────────
export const monthlyService = {
  myYear: (year: number) => api.get('/monthly-donations', { params: { year } }),
  pay: (data: { year: number; month: number; amount: number; paymentMethod: string }) => api.post('/monthly-donations/pay', data),
}

// ── Food Schedule ─────────────────────────────────────────────────────────────
export const foodService = {
  list: () => api.get('/food-schedules'),
  create: (data: { scheduledDate: string; mealType: string; imamId: string; notes?: string }) => api.post('/food-schedules', data),
  book: (id: string, paymentMethod: string) => api.post(`/food-schedules/${id}/book`, { paymentMethod }),
}

// ── Transactions ──────────────────────────────────────────────────────────────
export const transactionService = {
  list: (params?: { type?: string; from?: string; to?: string; page?: number; limit?: number }) => api.get('/transactions', { params }),
  summary: (params?: { from?: string; to?: string }) => api.get('/transactions/summary', { params }),
  create: (data: { type: string; category: string; amount: number; description?: string; transactionDate: string; receiptUrl?: string }) => api.post('/transactions', data),
}

// ── Salary ────────────────────────────────────────────────────────────────────
export const salaryService = {
  list: (params?: { imamId?: string; month?: number; year?: number; status?: string; page?: number }) => api.get('/salaries', { params }),
  my: (params?: { year?: number; page?: number }) => api.get('/salaries/my', { params }),
  create: (data: object) => api.post('/salaries', data),
  confirm: (id: string) => api.patch(`/salaries/${id}/confirm`),
}

// ── Announcements ─────────────────────────────────────────────────────────────
export const announcementService = {
  list: (params?: { page?: number }) => api.get('/announcements', { params }),
  create: (data: { title: string; content: string; targetRole?: string | null }) => api.post('/announcements', data),
  markRead: (id: string) => api.patch(`/announcements/${id}/read`),
}

// ── Users ─────────────────────────────────────────────────────────────────────
export const userService = {
  list: (params?: { page?: number; limit?: number }) => api.get('/users', { params }),
  updateRole: (id: string, role: string) => api.patch(`/users/${id}/role`, { role }),
  delete: (id: string) => api.delete(`/users/${id}`),
  me: () => api.get('/users/me'),
  updateLanguage: (language: string) => api.patch('/users/language', { language }),
}

// ── Admin Dashboard & Audit ───────────────────────────────────────────────────
export const adminService = {
  dashboard: () => api.get('/admin/dashboard'),
  auditLogs: (params?: { page?: number; limit?: number; tableName?: string; action?: string; userId?: string }) => api.get('/admin/audit-logs', { params }),
}

// ── Devices ───────────────────────────────────────────────────────────────────
export const deviceService = {
  register: (fcmToken: string, platform: string) => api.post('/devices', { fcmToken, platform }),
}
