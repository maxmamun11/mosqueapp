import type { Request, Response, NextFunction } from 'express'
import { Role } from '@prisma/client'
import { prisma } from '../lib/prisma'
import type { AuthRequest } from '../middleware/auth'
import { logAudit } from '../lib/auditLogger'

// ─── Self-service ────────────────────────────────────────────────────────────

export async function getMe(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        address: true,
        role: true,
        createdAt: true,
      },
    })

    if (!user) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    res.json({
      id: user.id,
      email: user.email,
      full_name: user.fullName,
      phone: user.phone,
      address: user.address,
      role: user.role,
      created_at: user.createdAt,
    })
  } catch (err) {
    next(err)
  }
}

export async function updateMe(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { full_name, phone, address } = req.body as {
      full_name?: string
      phone?: string | null
      address?: string | null
    }

    const data: Record<string, unknown> = {}
    if (full_name !== undefined) data.fullName = full_name
    if (phone !== undefined) data.phone = phone || null
    if (address !== undefined) data.address = address || null

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        address: true,
        role: true,
        updatedAt: true,
      },
    })

    res.json({
      id: user.id,
      email: user.email,
      full_name: user.fullName,
      phone: user.phone,
      address: user.address,
      role: user.role,
      updated_at: user.updatedAt,
    })
  } catch (err) {
    next(err)
  }
}

export async function updateLanguage(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { language } = req.body as { language: string }

    if (!['en', 'bn'].includes(language)) {
      res.status(400).json({ error: 'Invalid language. Supported: en, bn' })
      return
    }

    await prisma.user.update({
      where: { id: req.user!.id },
      data: { language },
    })

    res.json({ language })
  } catch (err) {
    next(err)
  }
}

// ─── Admin ───────────────────────────────────────────────────────────────────

export async function getAllUsers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 10))
    const skip = (page - 1) * limit

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          role: true,
          createdAt: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where: { deletedAt: null } }),
    ])

    res.json({
      data: users.map((u) => ({
        id: u.id,
        email: u.email,
        full_name: u.fullName,
        phone: u.phone,
        role: u.role,
        created_at: u.createdAt,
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

export async function updateUserRole(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params
    const { role } = req.body as { role: Role }

    const existing = await prisma.user.findUnique({ where: { id } })
    if (!existing || existing.deletedAt !== null) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, email: true, fullName: true, role: true },
    })

    void logAudit({
      userId: (req as AuthRequest).user?.id,
      action: 'UPDATE',
      tableName: 'users',
      recordId: id,
      oldData: { role: existing.role },
      newData: { role: user.role },
    })

    res.json({ id: user.id, email: user.email, full_name: user.fullName, role: user.role })
  } catch (err) {
    next(err)
  }
}

export async function deleteUser(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { id } = req.params

    if (id === req.user!.id) {
      res.status(400).json({ error: 'Cannot delete your own account' })
      return
    }

    const existing = await prisma.user.findUnique({ where: { id } })
    if (!existing || existing.deletedAt !== null) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    await prisma.user.update({ where: { id }, data: { deletedAt: new Date() } })

    void logAudit({
      userId: req.user!.id,
      action: 'DELETE',
      tableName: 'users',
      recordId: id,
      oldData: { email: existing.email, role: existing.role, fullName: existing.fullName },
    })

    res.json({ message: 'User deleted successfully' })
  } catch (err) {
    next(err)
  }
}
