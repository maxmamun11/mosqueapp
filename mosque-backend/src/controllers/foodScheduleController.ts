import type { Request, Response, NextFunction } from 'express'
import { Prisma } from '@prisma/client'
import { prisma } from '../lib/prisma'
import type { AuthRequest } from '../middleware/auth'

function toMidnightUTC(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

const scheduleSelect = {
  id: true,
  scheduledDate: true,
  mealType: true,
  status: true,
  notes: true,
  createdAt: true,
  imam: { select: { id: true, fullName: true, email: true } },
  sponsor: { select: { id: true, fullName: true } },
  donation: { select: { id: true, status: true, transactionId: true } },
} as const

// ─── POST /api/food-schedules ─────────────────────────────────────────────────

export async function createSchedule(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { scheduledDate, mealType, imamId, notes } = req.body as {
      scheduledDate: string; mealType: string; imamId: string; notes?: string
    }

    const imam = await prisma.user.findUnique({ where: { id: imamId } })
    if (!imam || imam.deletedAt !== null) { res.status(404).json({ error: 'Imam user not found' }); return }
    if (imam.role !== 'imam') { res.status(400).json({ error: `User "${imam.fullName}" does not have the imam role` }); return }

    const schedule = await prisma.foodSchedule.create({
      data: { scheduledDate: toMidnightUTC(new Date(scheduledDate)), mealType: mealType as 'breakfast' | 'lunch' | 'dinner', imamId, notes: notes || null },
      select: scheduleSelect,
    })

    res.status(201).json(formatSchedule(schedule))
  } catch (err) {
    if (isPrismaError(err, 'P2002')) { res.status(409).json({ error: 'A schedule for that date and meal type already exists' }); return }
    next(err)
  }
}

// ─── GET /api/food-schedules ──────────────────────────────────────────────────

export async function getSlots(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const from = toMidnightUTC(new Date())
    const to = new Date(from)
    to.setUTCDate(to.getUTCDate() + 30)

    const schedules = await prisma.foodSchedule.findMany({
      where: { scheduledDate: { gte: from, lt: to }, status: { not: 'cancelled' } },
      select: scheduleSelect,
      orderBy: [{ scheduledDate: 'asc' }, { mealType: 'asc' }],
    })
    res.json(schedules.map(formatSchedule))
  } catch (err) { next(err) }
}

// ─── POST /api/food-schedules/:id/book ───────────────────────────────────────
// DEMO payment — immediately confirms with a mock transaction ID

const MEAL_AMOUNT = Number(process.env.MEAL_PRICE ?? 500)

export async function bookMeal(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params
    const { paymentMethod } = req.body as { paymentMethod: string }

    const schedule = await prisma.foodSchedule.findUnique({ where: { id } })
    if (!schedule) { res.status(404).json({ error: 'Food schedule not found' }); return }
    if (schedule.status !== 'pending' || schedule.sponsoredBy !== null) {
      res.status(409).json({ error: `Slot is already ${schedule.status}` }); return
    }

    const sponsor = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { fullName: true } })
    if (!sponsor) { res.status(404).json({ error: 'User not found' }); return }

    const mealDate = schedule.scheduledDate.toISOString().slice(0, 10)
    const demoTxnId = `DEMO_${Date.now()}`

    const purpose = `Food Sponsorship – ${schedule.mealType} on ${mealDate}`

    // DEMO: atomically create paid donation + finance transaction + confirm schedule
    const [donation, booking] = await prisma.$transaction(async (tx) => {
      const don = await tx.donation.create({
        data: {
          donorId: req.user!.id,
          donorName: sponsor.fullName,
          amount: new Prisma.Decimal(MEAL_AMOUNT),
          purpose,
          paymentMethod,
          transactionId: demoTxnId,
          status: 'paid',
          foodScheduleId: id,
        },
      })

      // Record income in the finance ledger so Finance Dashboard reflects it
      await tx.transaction.create({
        data: {
          type: 'income',
          category: 'Food Sponsorship',
          amount: new Prisma.Decimal(MEAL_AMOUNT),
          description: purpose,
          recordedById: req.user!.id,
          transactionDate: new Date(),
        },
      })

      const fs = await tx.foodSchedule.update({
        where: { id },
        data: { sponsoredBy: req.user!.id, status: 'confirmed' },
        select: scheduleSelect,
      })

      return [don, fs]
    })

    res.status(200).json({
      message: 'Demo payment successful',
      booking: formatSchedule(booking),
      donation: {
        id: donation.id,
        amount: donation.amount.toString(),
        transaction_id: demoTxnId,
        status: donation.status,
        note: 'Demo payment — replace with real gateway in production',
      },
    })
  } catch (err) { next(err) }
}

// ─── helpers ─────────────────────────────────────────────────────────────────

type ScheduleRow = {
  id: string; scheduledDate: Date; mealType: string; status: string; notes: string | null; createdAt: Date
  imam: { id: string; fullName: string; email: string }
  sponsor: { id: string; fullName: string } | null
  donation: { id: string; status: string; transactionId: string | null } | null
}

function formatSchedule(s: ScheduleRow) {
  return {
    id: s.id,
    scheduled_date: s.scheduledDate.toISOString().slice(0, 10),
    meal_type: s.mealType,
    status: s.status,
    notes: s.notes,
    imam: s.imam,
    sponsor: s.sponsor,
    donation: s.donation,
    created_at: s.createdAt,
  }
}

function isPrismaError(err: unknown, code: string): boolean {
  return typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === code
}
