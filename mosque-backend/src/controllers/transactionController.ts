import type { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'
import type { AuthRequest } from '../middleware/auth'
import { logAudit } from '../lib/auditLogger'

const txSelect = {
  id: true,
  type: true,
  category: true,
  amount: true,
  description: true,
  transactionDate: true,
  receiptUrl: true,
  createdAt: true,
  recordedBy: { select: { id: true, fullName: true, email: true } },
} as const

type TxRow = {
  id: string
  type: string
  category: string
  amount: Prisma.Decimal
  description: string | null
  transactionDate: Date
  receiptUrl: string | null
  createdAt: Date
  recordedBy: { id: string; fullName: string; email: string }
}

function formatTx(t: TxRow) {
  return {
    id: t.id,
    type: t.type,
    category: t.category,
    amount: t.amount.toString(),
    description: t.description,
    transaction_date: t.transactionDate.toISOString().slice(0, 10),
    receipt_url: t.receiptUrl,
    created_at: t.createdAt,
    recorded_by: t.recordedBy,
  }
}

function endOfDay(d: Date): Date {
  const out = new Date(d)
  out.setUTCHours(23, 59, 59, 999)
  return out
}

// ─── POST /api/transactions ───────────────────────────────────────────────────
// Finance / Admin only

export async function createTransaction(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { type, category, amount, description, transactionDate, receiptUrl } =
      req.body as {
        type: 'income' | 'expense'
        category: string
        amount: number
        description?: string
        transactionDate: string | Date
        receiptUrl?: string
      }

    const tx = await prisma.transaction.create({
      data: {
        type,
        category,
        amount: new Prisma.Decimal(amount),
        description: description || null,
        recordedById: req.user!.id,
        transactionDate: new Date(transactionDate as string),
        receiptUrl: receiptUrl || null,
      },
      select: txSelect,
    })

    void logAudit({
      userId: req.user!.id,
      action: 'CREATE',
      tableName: 'transactions',
      recordId: (tx as TxRow).id,
      newData: formatTx(tx as TxRow),
    })

    res.status(201).json(formatTx(tx as TxRow))
  } catch (err) {
    next(err)
  }
}

// ─── GET /api/transactions ────────────────────────────────────────────────────
// Finance / Admin / Imam

export async function listTransactions(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    // After Joi validation, page/limit are numbers and from/to are Date objects
    const q = req.query as unknown as {
      type?: 'income' | 'expense'
      from?: Date
      to?: Date
      page: number
      limit: number
    }

    const where: Prisma.TransactionWhereInput = {}
    if (q.type) where.type = q.type
    if (q.from || q.to) {
      where.transactionDate = {
        ...(q.from ? { gte: new Date(q.from) } : {}),
        ...(q.to ? { lte: endOfDay(new Date(q.to)) } : {}),
      }
    }

    const page = Number(q.page)
    const limit = Number(q.limit)
    const skip = (page - 1) * limit

    const [total, rows] = await Promise.all([
      prisma.transaction.count({ where }),
      prisma.transaction.findMany({
        where,
        select: txSelect,
        orderBy: [{ transactionDate: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
    ])

    res.json({
      data: (rows as TxRow[]).map(formatTx),
      meta: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    })
  } catch (err) {
    next(err)
  }
}

// ─── GET /api/transactions/summary ───────────────────────────────────────────
// Finance / Admin / Imam

export async function getSummary(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const q = req.query as unknown as { from?: Date; to?: Date }

    const dateFilter: Prisma.TransactionWhereInput['transactionDate'] =
      q.from || q.to
        ? {
            ...(q.from ? { gte: new Date(q.from) } : {}),
            ...(q.to ? { lte: endOfDay(new Date(q.to)) } : {}),
          }
        : undefined

    const baseWhere: Prisma.TransactionWhereInput = dateFilter
      ? { transactionDate: dateFilter }
      : {}

    const [incomeAgg, expenseAgg] = await Promise.all([
      prisma.transaction.aggregate({
        where: { ...baseWhere, type: 'income' },
        _sum: { amount: true },
        _count: { id: true },
      }),
      prisma.transaction.aggregate({
        where: { ...baseWhere, type: 'expense' },
        _sum: { amount: true },
        _count: { id: true },
      }),
    ])

    const totalIncome = new Prisma.Decimal(incomeAgg._sum.amount?.toString() ?? '0')
    const totalExpense = new Prisma.Decimal(expenseAgg._sum.amount?.toString() ?? '0')
    const netBalance = totalIncome.minus(totalExpense)

    res.json({
      total_income: totalIncome.toString(),
      total_expense: totalExpense.toString(),
      net_balance: netBalance.toString(),
      income_count: incomeAgg._count.id,
      expense_count: expenseAgg._count.id,
      ...(q.from || q.to
        ? {
            period: {
              from: q.from ? new Date(q.from).toISOString().slice(0, 10) : null,
              to: q.to ? new Date(q.to).toISOString().slice(0, 10) : null,
            },
          }
        : {}),
    })
  } catch (err) {
    next(err)
  }
}

// ─── GET /api/transactions/:id ────────────────────────────────────────────────
// Finance / Admin / Imam

export async function getTransaction(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params

    const tx = await prisma.transaction.findUnique({
      where: { id },
      select: txSelect,
    })

    if (!tx) {
      res.status(404).json({ error: 'Transaction not found' })
      return
    }

    res.json(formatTx(tx as TxRow))
  } catch (err) {
    next(err)
  }
}
