import type { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'

export async function getDashboard(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const now = new Date()
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
    const startOfDay = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    )
    const currentMonth = now.getUTCMonth() + 1
    const currentYear = now.getUTCFullYear()

    const [
      donationsThisMonth,
      pendingFoodCount,
      unconfirmedSalaryCount,
      incomeAgg,
      expenseAgg,
      monthlyDonorStats,
      usersByRole,
      topDonors,
      recentLogs,
    ] = await Promise.all([
      // Donations: count + sum this calendar month
      prisma.donation.aggregate({
        where: { status: 'paid', createdAt: { gte: startOfMonth } },
        _count: { id: true },
        _sum: { amount: true },
      }),

      // Food schedules: pending slots from today onward
      prisma.foodSchedule.count({
        where: { status: 'pending', scheduledDate: { gte: startOfDay } },
      }),

      // Salaries not yet acknowledged by imam
      prisma.salaryPayment.count({
        where: { status: { in: ['pending', 'paid'] } },
      }),

      // Finance income this month
      prisma.transaction.aggregate({
        where: { type: 'income', transactionDate: { gte: startOfMonth } },
        _sum: { amount: true },
        _count: { id: true },
      }),

      // Finance expenses this month
      prisma.transaction.aggregate({
        where: { type: 'expense', transactionDate: { gte: startOfMonth } },
        _sum: { amount: true },
        _count: { id: true },
      }),

      // Monthly donor payments for current month
      prisma.monthlyDonor.groupBy({
        by: ['status'],
        where: { year: currentYear, month: currentMonth },
        _count: { id: true },
      }),

      // User counts grouped by role (excluding soft-deleted)
      prisma.user.groupBy({
        by: ['role'],
        where: { deletedAt: null },
        _count: { id: true },
      }),

      // Top 5 donors this month by total paid amount
      prisma.donation.groupBy({
        by: ['donorName'],
        where: { status: 'paid', createdAt: { gte: startOfMonth } },
        _sum: { amount: true },
        orderBy: { _sum: { amount: 'desc' } },
        take: 5,
      }),

      // Last 10 audit log entries for recent activity
      prisma.auditLog.findMany({
        select: {
          id: true,
          action: true,
          tableName: true,
          recordId: true,
          createdAt: true,
          user: { select: { id: true, fullName: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ])

    const totalIncome = new Prisma.Decimal(incomeAgg._sum.amount?.toString() ?? '0')
    const totalExpense = new Prisma.Decimal(expenseAgg._sum.amount?.toString() ?? '0')

    // Flatten monthly donor stats into a map
    const donorStatMap = Object.fromEntries(
      monthlyDonorStats.map((s) => [s.status, s._count.id]),
    )

    // Flatten user counts into a map
    const userCountMap = Object.fromEntries(
      usersByRole.map((r) => [r.role, r._count.id]),
    )

    res.json({
      donations: {
        this_month_count: donationsThisMonth._count.id,
        this_month_total: (donationsThisMonth._sum.amount?.toString() ?? '0.00'),
      },
      food_schedules: {
        pending_from_today: pendingFoodCount,
      },
      salaries: {
        unconfirmed_count: unconfirmedSalaryCount,
      },
      finance: {
        this_month_income: totalIncome.toString(),
        this_month_expense: totalExpense.toString(),
        this_month_net: totalIncome.minus(totalExpense).toString(),
        income_tx_count: incomeAgg._count.id,
        expense_tx_count: expenseAgg._count.id,
      },
      monthly_donors: {
        current_month: {
          paid: donorStatMap['paid'] ?? 0,
          unpaid: donorStatMap['unpaid'] ?? 0,
          advance: donorStatMap['advance'] ?? 0,
        },
      },
      users: {
        total: Object.values(userCountMap).reduce((a, b) => a + b, 0),
        by_role: {
          admin: userCountMap['admin'] ?? 0,
          finance: userCountMap['finance'] ?? 0,
          imam: userCountMap['imam'] ?? 0,
          member: userCountMap['member'] ?? 0,
          guest: userCountMap['guest'] ?? 0,
        },
      },
      top_donors_this_month: topDonors.map((d) => ({
        donor_name: d.donorName,
        total: d._sum.amount?.toString() ?? '0.00',
      })),
      recent_activity: recentLogs,
      generated_at: now.toISOString(),
    })
  } catch (err) {
    next(err)
  }
}
