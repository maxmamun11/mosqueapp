import type { Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'

export async function listAuditLogs(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const q = req.query as unknown as {
      userId?: string
      tableName?: string
      action?: string
      from?: Date
      to?: Date
      page: number
      limit: number
    }

    const page = Number(q.page)
    const limit = Number(q.limit)
    const skip = (page - 1) * limit

    const where: {
      userId?: string
      tableName?: string
      action?: string
      createdAt?: { gte?: Date; lte?: Date }
    } = {}

    if (q.userId) where.userId = q.userId
    if (q.tableName) where.tableName = q.tableName
    if (q.action) where.action = String(q.action).toUpperCase()
    if (q.from || q.to) {
      where.createdAt = {
        ...(q.from ? { gte: new Date(q.from) } : {}),
        ...(q.to ? { lte: new Date(q.to) } : {}),
      }
    }

    const [total, rows] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        select: {
          id: true,
          action: true,
          tableName: true,
          recordId: true,
          oldData: true,
          newData: true,
          createdAt: true,
          user: { select: { id: true, fullName: true, email: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ])

    res.json({
      data: rows,
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    })
  } catch (err) {
    next(err)
  }
}
