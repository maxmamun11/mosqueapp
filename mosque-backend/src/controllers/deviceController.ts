import type { Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'
import type { AuthRequest } from '../middleware/auth'

// ─── POST /api/devices ────────────────────────────────────────────────────────
// Any authenticated user — register or refresh an FCM token

export async function registerDevice(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { fcmToken, platform } = req.body as { fcmToken: string; platform: string }

    // Upsert on fcmToken uniqueness — handles token-recycled-to-new-user edge case
    const device = await prisma.userDevice.upsert({
      where: { fcmToken },
      create: { userId: req.user!.id, fcmToken, platform },
      update: { userId: req.user!.id, platform },
      select: { id: true, fcmToken: true, platform: true, createdAt: true },
    })

    res.status(201).json(device)
  } catch (err) {
    next(err)
  }
}

// ─── DELETE /api/devices/:token ───────────────────────────────────────────────
// Any authenticated user — unregister a specific FCM token

export async function unregisterDevice(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = decodeURIComponent(req.params.token)

    const device = await prisma.userDevice.findUnique({
      where: { fcmToken: token },
      select: { id: true, userId: true },
    })

    if (!device) {
      res.status(404).json({ error: 'Device not found' })
      return
    }

    if (device.userId !== req.user!.id) {
      res.status(403).json({ error: 'This device does not belong to you' })
      return
    }

    await prisma.userDevice.delete({ where: { fcmToken: token } })
    res.status(204).send()
  } catch (err) {
    next(err)
  }
}
