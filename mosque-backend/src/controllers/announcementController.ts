import type { Request, Response, NextFunction } from 'express'
import type { Role } from '@prisma/client'
import { prisma } from '../lib/prisma'
import type { AuthRequest } from '../middleware/auth'
import { sendAnnouncementPush } from '../services/fcmService'
import { logAudit } from '../lib/auditLogger'

const announcementSelect = {
  id: true,
  title: true,
  content: true,
  targetRole: true,
  isReadBy: true,
  createdAt: true,
  createdBy: { select: { id: true, fullName: true, role: true } },
} as const

type AnnouncementRow = {
  id: string
  title: string
  content: string
  targetRole: Role | null
  isReadBy: unknown
  createdAt: Date
  createdBy: { id: string; fullName: string; role: string }
}

function formatAnnouncement(a: AnnouncementRow, userId: string) {
  const isReadBy = (a.isReadBy as Record<string, string>) ?? {}
  return {
    id: a.id,
    title: a.title,
    content: a.content,
    target_role: a.targetRole,
    is_read: userId in isReadBy,
    read_count: Object.keys(isReadBy).length,
    created_at: a.createdAt,
    created_by: a.createdBy,
  }
}

// ─── POST /api/announcements ──────────────────────────────────────────────────
// Admin / Finance only

export async function createAnnouncement(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { title, content, targetRole = null } = req.body as {
      title: string
      content: string
      targetRole?: string | null
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        content,
        targetRole: (targetRole as Role) ?? null,
        createdById: req.user!.id,
      },
      select: announcementSelect,
    })

    void logAudit({
      userId: req.user!.id,
      action: 'CREATE',
      tableName: 'announcements',
      recordId: announcement.id,
      newData: { title, targetRole: targetRole ?? null },
    })

    res.status(201).json(formatAnnouncement(announcement as AnnouncementRow, req.user!.id))

    // Fire-and-forget FCM — response already sent
    setImmediate(() => {
      sendAnnouncementPush(title, content, targetRole ?? null, announcement.id).catch((err) => {
        console.error('[FCM] announcement push failed:', err)
      })
    })
  } catch (err) {
    next(err)
  }
}

// ─── GET /api/announcements ───────────────────────────────────────────────────
// All authenticated users — filtered to their role

export async function listAnnouncements(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const q = req.query as unknown as { page: number; limit: number }
    const page = Number(q.page)
    const limit = Number(q.limit)
    const skip = (page - 1) * limit

    const where = {
      OR: [{ targetRole: null }, { targetRole: req.user!.role as Role }],
    }

    const [total, rows] = await Promise.all([
      prisma.announcement.count({ where }),
      prisma.announcement.findMany({
        where,
        select: announcementSelect,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ])

    res.json({
      data: (rows as AnnouncementRow[]).map((a) =>
        formatAnnouncement(a, req.user!.id),
      ),
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    })
  } catch (err) {
    next(err)
  }
}

// ─── GET /api/announcements/:id ───────────────────────────────────────────────

export async function getAnnouncement(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params

    const announcement = await prisma.announcement.findUnique({
      where: { id },
      select: announcementSelect,
    })

    if (!announcement) {
      res.status(404).json({ error: 'Announcement not found' })
      return
    }

    const a = announcement as AnnouncementRow
    // Guard: user must be in the target role (or it's open to all)
    if (a.targetRole !== null && a.targetRole !== req.user!.role) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    res.json(formatAnnouncement(a, req.user!.id))
  } catch (err) {
    next(err)
  }
}

// ─── PATCH /api/announcements/:id/read ───────────────────────────────────────
// Any authenticated user — mark as read (idempotent)

export async function markAsRead(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params
    const userId = req.user!.id

    const announcement = await prisma.announcement.findUnique({
      where: { id },
      select: { id: true, targetRole: true, isReadBy: true },
    })

    if (!announcement) {
      res.status(404).json({ error: 'Announcement not found' })
      return
    }

    if (announcement.targetRole !== null && announcement.targetRole !== req.user!.role) {
      res.status(403).json({ error: 'Access denied' })
      return
    }

    const isReadBy = (announcement.isReadBy as Record<string, string>) ?? {}

    // Idempotent — already read
    if (userId in isReadBy) {
      res.json({ message: 'Already marked as read', read_at: isReadBy[userId] })
      return
    }

    const readAt = new Date().toISOString()
    await prisma.announcement.update({
      where: { id },
      data: { isReadBy: { ...isReadBy, [userId]: readAt } },
    })

    res.json({ message: 'Marked as read', read_at: readAt })
  } catch (err) {
    next(err)
  }
}
