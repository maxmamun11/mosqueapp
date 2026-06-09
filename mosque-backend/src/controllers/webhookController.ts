import type { Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'
import { verifyWebhookSignature } from '../services/paymentService'

// Separated so it can be retried / queued independently of the HTTP layer
async function processWebhookPayment(transactionId: string, status: string): Promise<void> {
  const donation = await prisma.donation.findUnique({
    where: { transactionId },
    include: { foodSchedule: true },
  })

  if (!donation) {
    console.error(`[webhook] No donation found for transactionId: ${transactionId}`)
    return
  }

  // Idempotency — already in a terminal state, skip
  if (donation.status === 'paid' || donation.status === 'refunded') {
    return
  }

  const isSuccess = status === 'success' || status === 'paid'
  const newDonationStatus = isSuccess ? ('paid' as const) : ('failed' as const)

  await prisma.$transaction(async (tx) => {
    await tx.donation.update({
      where: { id: donation.id },
      data: { status: newDonationStatus },
    })

    if (donation.foodSchedule) {
      await tx.foodSchedule.update({
        where: { id: donation.foodSchedule.id },
        data: isSuccess
          ? { status: 'confirmed' }
          : { status: 'pending', sponsoredBy: null },
      })
      if (!isSuccess) {
        // Un-link the donation from the food schedule (FK lives on Donation now)
        await tx.donation.update({
          where: { id: donation.id },
          data: { foodScheduleId: null },
        })
      }
    }
  })
}

async function handleWebhook(
  req: Request,
  res: Response,
  next: NextFunction,
  gateway: 'bkash' | 'nagad',
): Promise<void> {
  try {
    const signature = (req.headers['x-webhook-signature'] as string) ?? ''
    if (!verifyWebhookSignature(req.body, signature, gateway)) {
      res.status(401).json({ error: 'Invalid webhook signature' })
      return
    }

    const { transactionId, status } = req.body as {
      transactionId?: string
      status?: string
    }

    if (!transactionId) {
      res.status(400).json({ error: 'Missing transactionId' })
      return
    }

    // Acknowledge immediately — prevents gateway from retrying due to timeout
    res.json({ received: true })

    // Defer DB work so the response is already flushed before processing begins
    setImmediate(() => {
      processWebhookPayment(transactionId, status ?? '').catch((err) => {
        console.error(`[webhook:${gateway}] processing error for txn ${transactionId}:`, err)
      })
    })
  } catch (err) {
    next(err)
  }
}

export function handleBkashWebhook(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  return handleWebhook(req, res, next, 'bkash')
}

export function handleNagadWebhook(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  return handleWebhook(req, res, next, 'nagad')
}
