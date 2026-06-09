import type { Request, Response, NextFunction } from 'express'
import { prisma } from '../lib/prisma'
import { hashPassword, comparePassword } from '../utils/password'
import { generateToken } from '../utils/jwt'

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password, full_name, phone } = req.body as {
      email: string
      password: string
      full_name: string
      phone?: string
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      res.status(409).json({ error: 'Email already registered' })
      return
    }

    const passwordHash = await hashPassword(password)
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName: full_name,
        phone,
        role: 'member',
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
      },
    })

    res.status(201).json({
      id: user.id,
      email: user.email,
      full_name: user.fullName,
      role: user.role,
    })
  } catch (err) {
    next(err)
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as { email: string; password: string }

    const user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' })
      return
    }

    const valid = await comparePassword(password, user.passwordHash)
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' })
      return
    }

    const token = generateToken({ id: user.id, email: user.email, role: user.role })

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.fullName,
        role: user.role,
      },
    })
  } catch (err) {
    next(err)
  }
}
