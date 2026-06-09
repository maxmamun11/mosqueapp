import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

interface TokenPayload {
  id: string
  email: string
  role: string
}

export function generateToken(user: TokenPayload): string {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, {
    expiresIn: '7d',
  })
}

export function verifyToken(token: string): jwt.JwtPayload | string {
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch (error) {
    const err = error as Error
    throw new Error(`Invalid token: ${err.message}`)
  }
}
