import type { Request, Response, NextFunction } from 'express'
import { verifyToken as verifyJWT } from '../utils/jwt'

export interface AuthRequest extends Request {
  user?: {
    id: string
    email: string
    role: string
  }
}

export function verifyToken(req: AuthRequest, res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Missing or invalid Authorization header' })
      return
    }

    const token = authHeader.slice(7)
    const decoded = verifyJWT(token) as { id: string; email: string; role: string }
    req.user = decoded
    next()
  } catch (error) {
    const err = error as Error
    res.status(401).json({ error: err.message || 'Token verification failed' })
  }
}

export function roleCheck(roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'User not authenticated' })
      return
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: `Access denied. Required roles: ${roles.join(', ')}` })
      return
    }

    next()
  }
}
