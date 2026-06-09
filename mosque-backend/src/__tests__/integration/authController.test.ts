import type { Request, Response, NextFunction } from 'express'
import { register, login } from '../../controllers/authController'
import { prisma } from '../../__mocks__/prisma'
import { verifyToken } from '../../utils/jwt'

const makeReq = (body: Record<string, unknown> = {}): Request =>
  ({ body } as unknown as Request)

const makeRes = () => {
  const res = {
    status: jest.fn(),
    json: jest.fn(),
  } as unknown as Response
  ;(res.status as jest.Mock).mockReturnValue(res)
  ;(res.json as jest.Mock).mockReturnValue(res)
  return res
}

const makeNext = () => jest.fn() as unknown as NextFunction

const existingUser = {
  id: 'existing-1',
  email: 'taken@example.com',
  passwordHash: '$2b$10$hashedpassword',
  fullName: 'Existing User',
  role: 'member',
  phone: null,
  address: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  deletedAt: null,
}

const newUser = {
  id: 'new-user-1',
  email: 'new@example.com',
  fullName: 'New User',
  role: 'member',
}

beforeEach(() => {
  jest.resetAllMocks()
})

describe('register controller', () => {
  it('returns 409 when email is already registered', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(existingUser)

    const req = makeReq({ email: 'taken@example.com', password: 'pass123', full_name: 'Test' })
    const res = makeRes()
    const next = makeNext()

    await register(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(409)
    expect((res.json as jest.Mock).mock.calls[0][0]).toMatchObject({ error: 'Email already registered' })
    expect(prisma.user.create).not.toHaveBeenCalled()
  })

  it('returns 201 with user object on success', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)
    ;(prisma.user.create as jest.Mock).mockResolvedValue(newUser)

    const req = makeReq({ email: 'new@example.com', password: 'pass123', full_name: 'New User' })
    const res = makeRes()
    const next = makeNext()

    await register(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(201)
    const body = (res.json as jest.Mock).mock.calls[0][0]
    expect(body.id).toBe('new-user-1')
    expect(body.email).toBe('new@example.com')
    expect(body.full_name).toBe('New User')
    expect(body.role).toBe('member')
  })

  it('does not return passwordHash in the response', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)
    ;(prisma.user.create as jest.Mock).mockResolvedValue(newUser)

    const req = makeReq({ email: 'new@example.com', password: 'pass123', full_name: 'New User' })
    const res = makeRes()
    const next = makeNext()

    await register(req, res, next)

    const body = (res.json as jest.Mock).mock.calls[0][0]
    expect(body.passwordHash).toBeUndefined()
    expect(body.password).toBeUndefined()
  })

  it('calls next(err) on unexpected database error', async () => {
    const dbError = new Error('DB connection failed')
    ;(prisma.user.findUnique as jest.Mock).mockRejectedValue(dbError)

    const req = makeReq({ email: 'x@y.com', password: 'pass123', full_name: 'X Y' })
    const res = makeRes()
    const next = makeNext()

    await register(req, res, next)

    expect(next).toHaveBeenCalledWith(dbError)
  })
})

describe('login controller', () => {
  it('returns 401 when user is not found', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)

    const req = makeReq({ email: 'nobody@example.com', password: 'pass123' })
    const res = makeRes()
    const next = makeNext()

    await login(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(401)
    expect((res.json as jest.Mock).mock.calls[0][0]).toMatchObject({ error: 'Invalid email or password' })
  })

  it('returns 401 when password is incorrect', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...existingUser,
      email: 'user@example.com',
    })

    const req = makeReq({ email: 'user@example.com', password: 'wrongpassword' })
    const res = makeRes()
    const next = makeNext()

    await login(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(401)
    expect((res.json as jest.Mock).mock.calls[0][0]).toMatchObject({ error: 'Invalid email or password' })
  })

  it('returns 200 with token and user on success', async () => {
    // Create a real bcrypt hash so comparePassword works
    const { hashPassword } = await import('../../utils/password')
    const hash = await hashPassword('correctpassword')

    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...existingUser,
      email: 'user@example.com',
      passwordHash: hash,
    })

    const req = makeReq({ email: 'user@example.com', password: 'correctpassword' })
    const res = makeRes()
    const next = makeNext()

    await login(req, res, next)

    expect(res.status).not.toHaveBeenCalled()
    const body = (res.json as jest.Mock).mock.calls[0][0]
    expect(typeof body.token).toBe('string')
    expect(body.user.email).toBe('user@example.com')
    expect(body.user.role).toBe('member')
  }, 15000)

  it('token in response is a verifiable JWT with correct payload', async () => {
    const { hashPassword } = await import('../../utils/password')
    const hash = await hashPassword('mypassword')

    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...existingUser,
      id: 'user-abc',
      email: 'verify@example.com',
      passwordHash: hash,
      role: 'admin',
    })

    const req = makeReq({ email: 'verify@example.com', password: 'mypassword' })
    const res = makeRes()
    const next = makeNext()

    await login(req, res, next)

    const body = (res.json as jest.Mock).mock.calls[0][0]
    const decoded = verifyToken(body.token) as { id: string; email: string; role: string }
    expect(decoded.id).toBe('user-abc')
    expect(decoded.email).toBe('verify@example.com')
    expect(decoded.role).toBe('admin')
  }, 15000)

  it('calls next(err) on unexpected database error', async () => {
    const dbError = new Error('DB read failed')
    ;(prisma.user.findUnique as jest.Mock).mockRejectedValue(dbError)

    const req = makeReq({ email: 'x@y.com', password: 'pass' })
    const res = makeRes()
    const next = makeNext()

    await login(req, res, next)

    expect(next).toHaveBeenCalledWith(dbError)
  })
})
