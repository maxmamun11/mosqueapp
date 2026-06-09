import { randomUUID } from 'crypto'
import type { Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'
import type { AuthRequest } from '../middleware/auth'
import { logAudit } from '../lib/auditLogger'   // <-- add this import

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

// ─── GET /api/monthly-donations?year=YYYY ────────────────────────────────────
// Returns a 12-month calendar for the given year (defaults to current year).

export async function getMyYearStatus(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const currentYear = new Date().getFullYear()
    const rawYear = parseInt(req.query.year as string)
    const year = Number.isInteger(rawYear) && rawYear >= 2020 ? rawYear : currentYear

    const records = await prisma.monthlyDonor.findMany({
      where: { memberId: req.user!.id, year },
      select: {
        month: true,
        amount: true,
        status: true,
        paymentDate: true,
        donationId: true,
      },
    })

    const byMonth = new Map(records.map((r) => [r.month, r]))

    const calendar = MONTH_NAMES.map((name, i) => {
      const m = i + 1
      const record = byMonth.get(m)
      return {
        month: m,
        month_name: name,
        status: record?.status ?? 'unpaid',
        amount: record ? record.amount.toString() : null,
        payment_date: record?.paymentDate ?? null,
        donation_id: record?.donationId ?? null,
      }
    })

    res.json({ year, calendar })
  } catch (err) {
    next(err)
  }
}

// ─── POST /api/monthly-donations/pay ─────────────────────────────────────────
// Creates a Donation + MonthlyDonor record for the given month (online payment stub).

export async function payMonth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { year, month, amount, paymentMethod } = req.body as {
      year: number
      month: number
      amount: number
      paymentMethod: string
    }

    const existing = await prisma.monthlyDonor.findUnique({
      where: { memberId_year_month: { memberId: req.user!.id, year, month } },
    })
    if (existing && existing.status !== 'unpaid') {
      res.status(409).json({
        error: `Month ${MONTH_NAMES[month - 1]} ${year} is already ${existing.status}.`,
      })
      return
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { fullName: true },
    })
    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    const mockTxnId = `MOCK-${randomUUID()}`
    const purpose = `Monthly Donation – ${MONTH_NAMES[month - 1]} ${year}`

    const now = new Date()
    const isAdvance = year > now.getFullYear() ||
      (year === now.getFullYear() && month > now.getMonth() + 1)
    const monthlyStatus = isAdvance ? 'advance' : 'paid'

    const [donation, monthlyDonor] = await prisma.$transaction(async (tx) => {
      const don = await tx.donation.create({
        data: {
          donorId: req.user!.id,
          donorName: user.fullName,
          amount: new Prisma.Decimal(amount),
          purpose,
          paymentMethod,
          transactionId: mockTxnId,
          status: 'paid',
        },
        select: {
          id: true,
          amount: true,
          purpose: true,
          paymentMethod: true,
          transactionId: true,
          status: true,
          createdAt: true,
        },
      })

      await tx.transaction.create({
        data: {
          type: 'income',
          category: 'Monthly Donation',
          amount: new Prisma.Decimal(amount),
          description: purpose,
          recordedById: req.user!.id,
          transactionDate: now,
        },
      })

      const md = await tx.monthlyDonor.upsert({
        where: { memberId_year_month: { memberId: req.user!.id, year, month } },
        create: {
          memberId: req.user!.id,
          year,
          month,
          amount: new Prisma.Decimal(amount),
          status: monthlyStatus,
          paymentDate: now,
          donationId: don.id,
        },
        update: {
          amount: new Prisma.Decimal(amount),
          status: monthlyStatus,
          paymentDate: now,
          donationId: don.id,
        },
        select: {
          id: true,
          year: true,
          month: true,
          amount: true,
          status: true,
          paymentDate: true,
        },
      })

      return [don, md]
    })

    res.status(201).json({
      monthly_donor: {
        id: monthlyDonor.id,
        year: monthlyDonor.year,
        month: monthlyDonor.month,
        month_name: MONTH_NAMES[month - 1],
        amount: monthlyDonor.amount.toString(),
        status: monthlyDonor.status,
        payment_date: monthlyDonor.paymentDate,
      },
      donation: {
        id: donation.id,
        amount: donation.amount.toString(),
        purpose: donation.purpose,
        payment_method: donation.paymentMethod,
        transaction_id: donation.transactionId,
        status: donation.status,
        created_at: donation.createdAt,
      },
    })
  } catch (err) {
    next(err)
  }
}

// =============================================================================
// NEW: Cash payment endpoint for finance/admin to manually mark a month as paid
// =============================================================================

export async function markMonthPaidByCash(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { memberId, year, month, amount } = req.body as {
      memberId: string
      year: number
      month: number
      amount: number
    }

    // Validate member exists and is a member
    const member = await prisma.user.findUnique({
      where: { id: memberId },
      select: { id: true, fullName: true, role: true },
    })
    if (!member || member.role !== 'member') {
      res.status(400).json({ error: 'Invalid member ID – user is not a member' })
      return
    }

    // Find existing monthly donor record (or create one as unpaid)
    let monthly = await prisma.monthlyDonor.findUnique({
      where: { memberId_year_month: { memberId, year, month } },
    })
    if (!monthly) {
      monthly = await prisma.monthlyDonor.create({
        data: {
          memberId,
          year,
          month,
          amount: new Prisma.Decimal(amount),
          status: 'unpaid',
        },
      })
    }

    if (monthly.status === 'paid') {
      res.status(409).json({ error: 'This month is already paid' })
      return
    }

    // Generate a cash transaction ID
    const transactionId = `CASH_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
    const purpose = `Monthly Donation (Cash) – ${MONTH_NAMES[month - 1]} ${year}`

    const now = new Date()

    // Use transaction to create donation + update monthly donor + record income
    const [donation, updatedMonthly] = await prisma.$transaction(async (tx) => {
      // 1) Create donation (already paid)
      const don = await tx.donation.create({
        data: {
          donorId: memberId,
          donorName: member.fullName,
          amount: new Prisma.Decimal(amount),
          purpose,
          paymentMethod: 'cash',
          transactionId,
          status: 'paid',
        },
        select: {
          id: true,
          amount: true,
          purpose: true,
          paymentMethod: true,
          transactionId: true,
          status: true,
          createdAt: true,
        },
      })

      // 2) Record income in finance ledger (transaction table)
      await tx.transaction.create({
        data: {
          type: 'income',
          category: 'Monthly Donation',
          amount: new Prisma.Decimal(amount),
          description: purpose,
          recordedById: req.user!.id, // the finance officer who recorded cash
          transactionDate: now,
        },
      })

      // 3) Update monthly donor (set paid)
      const md = await tx.monthlyDonor.update({
        where: { id: monthly.id },
        data: {
          status: 'paid',
          paymentDate: now,
          donationId: don.id,
        },
      })

      return [don, md]
    })

    // Audit log
    void logAudit({
      userId: req.user!.id,
      action: 'UPDATE',
      tableName: 'monthly_donors',
      recordId: monthly.id,
      newData: { status: 'paid', paymentDate: now, donationId: donation.id },
    })

    res.json({
      success: true,
      monthly_donor: {
        id: updatedMonthly.id,
        year: updatedMonthly.year,
        month: updatedMonthly.month,
        month_name: MONTH_NAMES[month - 1],
        amount: updatedMonthly.amount.toString(),
        status: updatedMonthly.status,
        payment_date: updatedMonthly.paymentDate,
      },
      donation: {
        id: donation.id,
        amount: donation.amount.toString(),
        purpose: donation.purpose,
        payment_method: donation.paymentMethod,
        transaction_id: donation.transactionId,
        status: donation.status,
        created_at: donation.createdAt,
      },
    })
  } catch (err) {
    next(err)
  }
}