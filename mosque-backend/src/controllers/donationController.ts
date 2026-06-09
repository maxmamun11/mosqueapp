import type { Request, Response, NextFunction } from 'express'
import { Prisma, DonationStatus } from '@prisma/client'
import { prisma } from '../lib/prisma'
import type { AuthRequest } from '../middleware/auth'
import { logAudit } from '../lib/auditLogger'

const VALID_STATUSES = new Set<string>(Object.values(DonationStatus))

export async function listDonations(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 10))
    const skip = (page - 1) * limit

    const where: Prisma.DonationWhereInput = {}

    const { status, purpose } = req.query as Record<string, string | undefined>

    if (status !== undefined) {
      if (!VALID_STATUSES.has(status)) {
        res.status(400).json({
          error: `Invalid status. Must be one of: ${[...VALID_STATUSES].join(', ')}`,
        })
        return
      }
      where.status = status as DonationStatus
    }

    if (purpose) {
      where.purpose = { contains: purpose }
    }

    const [donations, total] = await Promise.all([
      prisma.donation.findMany({
        where,
        select: {
          id: true,
          donorName: true,
          amount: true,
          purpose: true,
          paymentMethod: true,
          status: true,
          createdAt: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.donation.count({ where }),
    ])

    res.json({
      data: donations.map((d) => ({
        id: d.id,
        donor_name: d.donorName,
        amount: d.amount.toString(),
        purpose: d.purpose,
        payment_method: d.paymentMethod,
        status: d.status,
        created_at: d.createdAt,
      })),
      meta: {
        total,
        page,
        limit,
        total_pages: Math.ceil(total / limit),
      },
    })
  } catch (err) {
    next(err)
  }
}

// ─── Member: create donation ──────────────────────────────────────────────────

export async function createDonation(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { amount, purpose, paymentMethod } = req.body as {
      amount: number
      purpose: string
      paymentMethod: string
    }

    // Fetch current fullName from DB — JWT payload does not carry it
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { fullName: true },
    })

    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    const donation = await prisma.donation.create({
      data: {
        donorId: req.user!.id,
        donorName: user.fullName,
        amount: new Prisma.Decimal(amount),
        purpose,
        paymentMethod,
        status: 'pending',
      },
      select: {
        id: true,
        donorName: true,
        amount: true,
        purpose: true,
        paymentMethod: true,
        transactionId: true,
        status: true,
        createdAt: true,
      },
    })

    void logAudit({
      userId: req.user!.id,
      action: 'CREATE',
      tableName: 'donations',
      recordId: donation.id,
      newData: { ...donation, amount: donation.amount.toString() },
    })

    res.status(201).json({
      id: donation.id,
      donor_name: donation.donorName,
      amount: donation.amount.toString(),
      purpose: donation.purpose,
      payment_method: donation.paymentMethod,
      transaction_id: donation.transactionId,
      status: donation.status,
      created_at: donation.createdAt,
    })
  } catch (err) {
    next(err)
  }
}

// ─── Member: own donation history ─────────────────────────────────────────────

export async function getMyDonations(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const donations = await prisma.donation.findMany({
      where: { donorId: req.user!.id },
      select: {
        id: true,
        donorName: true,
        amount: true,
        purpose: true,
        paymentMethod: true,
        transactionId: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    res.json(
      donations.map((d) => ({
        id: d.id,
        donor_name: d.donorName,
        amount: d.amount.toString(),
        purpose: d.purpose,
        payment_method: d.paymentMethod,
        transaction_id: d.transactionId,
        status: d.status,
        created_at: d.createdAt,
        updated_at: d.updatedAt,
      })),
    )
  } catch (err) {
    next(err)
  }
}


// ─── Finance/Admin: record a cash donation (manual) ──────────────────────────

export async function recordCashDonation(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const {
      donorId,
      amount,
      purpose,
      monthlyDonorId,
      foodScheduleId,
      notes,
    } = req.body as {
      donorId: string
      amount: number
      purpose: string
      monthlyDonorId?: string
      foodScheduleId?: string
      notes?: string
    }

    // Validate donor
    const donor = await prisma.user.findUnique({
      where: { id: donorId },
      select: { id: true, fullName: true, role: true },
    })
    if (!donor || donor.role !== 'member') {
      res.status(400).json({ error: 'Invalid member ID – user is not a member' })
      return
    }

    // Generate a unique transaction ID for cash payment
    const transactionId = `CASH_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`

    // Create the donation record with status = 'paid' (no pending)
    const donation = await prisma.donation.create({
      data: {
        donorId: donor.id,
        donorName: donor.fullName,
        amount: new Prisma.Decimal(amount),
        purpose,
        paymentMethod: 'cash',
        transactionId,
        status: 'paid',
      },
      select: {
        id: true,
        donorName: true,
        amount: true,
        purpose: true,
        paymentMethod: true,
        transactionId: true,
        status: true,
        createdAt: true,
      },
    })

    // If linked to a monthly donor record, mark that month as paid
    if (monthlyDonorId) {
      const monthly = await prisma.monthlyDonor.findUnique({
        where: { id: monthlyDonorId },
      })
      if (!monthly) {
        res.status(404).json({ error: 'Monthly donor record not found' })
        return
      }
      if (monthly.status === 'paid') {
        res.status(409).json({ error: 'This month is already paid' })
        return
      }
      await prisma.monthlyDonor.update({
        where: { id: monthlyDonorId },
        data: {
          status: 'paid',
          paymentDate: new Date(),
          donationId: donation.id,
        },
      })
    }

    // If linked to a food schedule, confirm that meal
    if (foodScheduleId) {
      const slot = await prisma.foodSchedule.findUnique({
        where: { id: foodScheduleId },
      })
      if (!slot) {
        res.status(404).json({ error: 'Food schedule record not found' })
        return
      }
      if (slot.status === 'confirmed') {
        res.status(409).json({ error: 'Meal already confirmed' })
        return
      }
      await prisma.foodSchedule.update({
        where: { id: foodScheduleId },
        data: {
          status: 'confirmed',
          donation: { connect: { id: donation.id } },
          sponsoredBy: donorId,
        },
      })
    }

    // Audit log (the person who recorded this cash payment)
    void logAudit({
      userId: req.user!.id,
      action: 'CREATE',
      tableName: 'donations',
      recordId: donation.id,
      newData: {
        ...donation,
        amount: donation.amount.toString(),
        notes: notes || null,
        recordedBy: req.user!.id,
      },
    })

    res.status(201).json({
      success: true,
      donation: {
        id: donation.id,
        donor_name: donation.donorName,
        amount: donation.amount.toString(),
        purpose: donation.purpose,
        payment_method: donation.paymentMethod,
        transaction_id: donation.transactionId,
        status: donation.status,
        created_at: donation.createdAt,
      },
      message: 'Cash payment recorded successfully',
    })
  } catch (err) {
    next(err)
  }
}