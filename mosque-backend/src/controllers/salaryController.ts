import type { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'
import type { AuthRequest } from '../middleware/auth'
import { logAudit } from '../lib/auditLogger'

// ─────────────────────────────────────────────────────────────────────────────
// SELECT (without deductions)
const salarySelect = {
  id: true,
  month: true,
  year: true,
  baseAmount: true,
  bonuses: true,
  netAmount: true,
  paymentDate: true,
  paymentMethod: true,
  transactionId: true,
  status: true,
  confirmedByImamAt: true,
  createdAt: true,
  imam: { select: { id: true, fullName: true, email: true } },
  recordedBy: { select: { id: true, fullName: true } },
} as const

type SalaryRow = {
  id: string
  month: number
  year: number
  baseAmount: Prisma.Decimal
  bonuses: Prisma.Decimal
  netAmount: Prisma.Decimal
  paymentDate: Date
  paymentMethod: string
  transactionId: string | null
  status: string
  confirmedByImamAt: Date | null
  createdAt: Date
  imam: { id: string; fullName: string; email: string }
  recordedBy: { id: string; fullName: string }
}

function formatSalary(s: SalaryRow) {
  return {
    id: s.id,
    month: s.month,
    year: s.year,
    base_amount: s.baseAmount.toString(),
    bonuses: s.bonuses.toString(),
    net_amount: s.netAmount.toString(),
    payment_date: s.paymentDate.toISOString().slice(0, 10),
    payment_method: s.paymentMethod,
    transaction_id: s.transactionId,
    status: s.status,
    confirmed_by_imam_at: s.confirmedByImamAt,
    created_at: s.createdAt,
    imam: s.imam,
    recorded_by: s.recordedBy,
  }
}

function isPrismaError(err: unknown, code: string): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: string }).code === code
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/salaries  (Finance / Admin only)
export async function createSalary(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const {
      imamId,
      month,
      year,
      baseAmount,
      bonuses = 0,
      paymentDate,
      paymentMethod,
      transactionId,
    } = req.body as {
      imamId: string
      month: number
      year: number
      baseAmount: number
      bonuses?: number
      paymentDate: string | Date
      paymentMethod: string
      transactionId?: string
    }

    // Check that the imam exists and is not deleted
    const imam = await prisma.user.findUnique({ where: { id: imamId } })
    if (!imam || imam.deletedAt !== null) {
      res.status(404).json({ error: 'Imam user not found' })
      return
    }
    if (imam.role !== 'imam') {
      res.status(400).json({
        error: `User "${imam.fullName}" does not have the imam role`,
      })
      return
    }

    // Calculate net = base + bonuses (no deductions)
    const base = new Prisma.Decimal(baseAmount)
    const bon = new Prisma.Decimal(bonuses)
    const net = base.plus(bon)

    const salary = await prisma.salaryPayment.create({
      data: {
        imamId,
        month,
        year,
        baseAmount: base,
        bonuses: bon,
        netAmount: net,
        paymentDate: new Date(paymentDate as string),
        paymentMethod,
        transactionId: transactionId || null,
        recordedById: req.user!.id,
      },
      select: salarySelect,
    })

    void logAudit({
      userId: req.user!.id,
      action: 'CREATE',
      tableName: 'salary_payments',
      recordId: (salary as SalaryRow).id,
      newData: formatSalary(salary as SalaryRow),
    })

    res.status(201).json(formatSalary(salary as SalaryRow))
  } catch (err) {
    if (isPrismaError(err, 'P2002')) {
      res.status(409).json({
        error: 'A salary record for this imam in that month/year already exists',
      })
      return
    }
    next(err)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/salaries  (Finance / Admin only)
export async function listSalaries(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const q = req.query as unknown as {
      imamId?: string
      month?: number
      year?: number
      status?: string
      page: number
      limit: number
    }

    const where: Prisma.SalaryPaymentWhereInput = {}
    if (q.imamId) where.imamId = q.imamId
    if (q.month) where.month = Number(q.month)
    if (q.year) where.year = Number(q.year)
    if (q.status) where.status = q.status as Prisma.EnumSalaryStatusFilter

    const page = Number(q.page)
    const limit = Number(q.limit)
    const skip = (page - 1) * limit

    const [total, rows] = await Promise.all([
      prisma.salaryPayment.count({ where }),
      prisma.salaryPayment.findMany({
        where,
        select: salarySelect,
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        skip,
        take: limit,
      }),
    ])

    res.json({
      data: (rows as SalaryRow[]).map(formatSalary),
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    })
  } catch (err) {
    next(err)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/salaries/my  (Imam only – own salary history)
export async function getMySalaries(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const q = req.query as unknown as { year?: number; page: number; limit: number }

    const where: Prisma.SalaryPaymentWhereInput = { imamId: req.user!.id }
    if (q.year) where.year = Number(q.year)

    const page = Number(q.page)
    const limit = Number(q.limit)
    const skip = (page - 1) * limit

    const [total, rows] = await Promise.all([
      prisma.salaryPayment.count({ where }),
      prisma.salaryPayment.findMany({
        where,
        select: salarySelect,
        orderBy: [{ year: 'desc' }, { month: 'desc' }],
        skip,
        take: limit,
      }),
    ])

    res.json({
      data: (rows as SalaryRow[]).map(formatSalary),
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    })
  } catch (err) {
    next(err)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/salaries/:id  (Imam may see own; Finance/Admin see any)
export async function getSalary(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params

    const salary = await prisma.salaryPayment.findUnique({
      where: { id },
      select: salarySelect,
    })

    if (!salary) {
      res.status(404).json({ error: 'Salary record not found' })
      return
    }

    if (req.user!.role === 'imam' && (salary as SalaryRow).imam.id !== req.user!.id) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    res.json(formatSalary(salary as SalaryRow))
  } catch (err) {
    next(err)
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PATCH /api/salaries/:id/confirm  (Imam only – confirm receipt)
export async function confirmReceipt(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params

    const salary = await prisma.salaryPayment.findUnique({
      where: { id },
      select: { id: true, imamId: true, status: true },
    })

    if (!salary) {
      res.status(404).json({ error: 'Salary record not found' })
      return
    }

    if (salary.imamId !== req.user!.id) {
      res.status(403).json({ error: 'This salary record does not belong to you' })
      return
    }

    if (salary.status !== 'paid') {
      res.status(409).json({
        error: `Cannot confirm — salary status is "${salary.status}"`,
      })
      return
    }

    const updated = await prisma.salaryPayment.update({
      where: { id },
      data: {
        status: 'confirmed_by_imam',
        confirmedByImamAt: new Date(),
      },
      select: salarySelect,
    })

    void logAudit({
      userId: req.user!.id,
      action: 'UPDATE',
      tableName: 'salary_payments',
      recordId: id,
      oldData: { status: salary.status },
      newData: { status: 'confirmed_by_imam', confirmedByImamAt: (updated as SalaryRow).confirmedByImamAt },
    })

    res.json(formatSalary(updated as SalaryRow))
  } catch (err) {
    next(err)
  }
}