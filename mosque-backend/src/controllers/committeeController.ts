import type { Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'

// ─── GET /api/committee ───────────────────────────────────────────────────────
export async function listCommittee(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const members = await prisma.committeeMember.findMany({ orderBy: { displayOrder: 'asc' } })
    res.json(members)
  } catch (err) { next(err) }
}

// ─── POST /api/committee ──────────────────────────────────────────────────────
export async function createMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, position, photoUrl, phone, email, displayOrder } = req.body as {
      name: string; position: string; photoUrl?: string; phone?: string; email?: string; displayOrder?: number
    }
    const member = await prisma.committeeMember.create({
      data: { name, position, photoUrl: photoUrl || null, phone: phone || null, email: email || null, displayOrder: displayOrder ?? 0 },
    })
    res.status(201).json(member)
  } catch (err) { next(err) }
}

// ─── PATCH /api/committee/:id ─────────────────────────────────────────────────
export async function updateMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params
    const { name, position, photoUrl, phone, email, displayOrder } = req.body as {
      name?: string; position?: string; photoUrl?: string | null; phone?: string | null; email?: string | null; displayOrder?: number
    }
    const existing = await prisma.committeeMember.findUnique({ where: { id } })
    if (!existing) { res.status(404).json({ error: 'Member not found' }); return }

    const updated = await prisma.committeeMember.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(position && { position }),
        ...(photoUrl !== undefined && { photoUrl }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(displayOrder !== undefined && { displayOrder }),
      },
    })
    res.json(updated)
  } catch (err) { next(err) }
}

// ─── DELETE /api/committee/:id ────────────────────────────────────────────────
export async function deleteMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params
    const existing = await prisma.committeeMember.findUnique({ where: { id } })
    if (!existing) { res.status(404).json({ error: 'Member not found' }); return }
    await prisma.committeeMember.delete({ where: { id } })
    res.status(204).send()
  } catch (err) { next(err) }
}
