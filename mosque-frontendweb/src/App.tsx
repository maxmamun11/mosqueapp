import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { AppLayout } from './components/layout/AppLayout'
import { ProtectedRoute } from './components/ProtectedRoute'

import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import DashboardRedirect from './pages/DashboardRedirect'
import DonationsPage from './pages/public/DonationsPage'
import MyDonationsPage from './pages/member/MyDonationsPage'
import MonthlyDonorPage from './pages/member/MonthlyDonorPage'
import FoodSchedulePage from './pages/member/FoodSchedulePage'
import FinanceDashboardPage from './pages/finance/FinanceDashboardPage'
import TransactionsPage from './pages/finance/TransactionsPage'
import SalaryPage from './pages/finance/SalaryPage'
import AnnouncementsPage from './pages/finance/AnnouncementsPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import UsersPage from './pages/admin/UsersPage'
import AuditLogsPage from './pages/admin/AuditLogsPage'
import BulkUploadPage from './pages/admin/BulkUploadPage'
import ImamDashboardPage from './pages/imam/ImamDashboardPage'
import ImamSalaryPage from './pages/imam/ImamSalaryPage'
import CommitteePage from './pages/public/CommitteePage'

const qc = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } })

export default function App() {
  return (
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route path="/" element={<DonationsPage />} />
            <Route path="/dashboard" element={<DashboardRedirect />} />
            <Route path="/donations" element={<DonationsPage />} />

            <Route path="/my-donations" element={<ProtectedRoute allowedRoles={['admin','finance','imam','member']}><MyDonationsPage /></ProtectedRoute>} />
            <Route path="/monthly" element={<ProtectedRoute allowedRoles={['admin','finance','imam','member']}><MonthlyDonorPage /></ProtectedRoute>} />
            <Route path="/food-schedule" element={<ProtectedRoute allowedRoles={['admin','finance','imam','member']}><FoodSchedulePage /></ProtectedRoute>} />

            <Route path="/finance" element={<ProtectedRoute allowedRoles={['admin','finance']}><FinanceDashboardPage /></ProtectedRoute>} />
            <Route path="/transactions" element={<ProtectedRoute allowedRoles={['admin','finance']}><TransactionsPage /></ProtectedRoute>} />
            <Route path="/salary" element={<ProtectedRoute allowedRoles={['admin','finance']}><SalaryPage /></ProtectedRoute>} />
            <Route path="/announcements" element={<ProtectedRoute allowedRoles={['admin','finance']}><AnnouncementsPage /></ProtectedRoute>} />

            <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute allowedRoles={['admin']}><UsersPage /></ProtectedRoute>} />
            <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRoles={['admin']}><AuditLogsPage /></ProtectedRoute>} />
            <Route path="/admin/bulk-upload" element={<ProtectedRoute allowedRoles={['admin']}><BulkUploadPage /></ProtectedRoute>} />

            <Route path="/imam/dashboard" element={<ProtectedRoute allowedRoles={['imam']}><ImamDashboardPage /></ProtectedRoute>} />
            <Route path="/imam/salary" element={<ProtectedRoute allowedRoles={['imam']}><ImamSalaryPage /></ProtectedRoute>} />
            <Route path="/committee" element={<CommitteePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <Toaster richColors position="top-right" />
    </QueryClientProvider>
  )
}
