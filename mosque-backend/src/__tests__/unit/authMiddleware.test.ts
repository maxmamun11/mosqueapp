import type { Response, NextFunction } from 'express'
import { verifyToken, roleCheck, AuthRequest } from '../../middleware/auth'
import { generateToken } from '../../utils/jwt'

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

describe('verifyToken middleware', () => {
  it('returns 401 when Authorization header is missing', () => {
    const req = { headers: {} } as AuthRequest
    const res = makeRes()
    const next = makeNext()

    verifyToken(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(401)
    expect(next).not.toHaveBeenCalled()
  })

  it('returns 401 when header does not start with "Bearer "', () => {
    const req = { headers: { authorization: 'Basic sometoken' } } as AuthRequest
    const res = makeRes()
    const next = makeNext()

    verifyToken(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(401)
    expect(next).not.toHaveBeenCalled()
  })

  it('returns 401 for an invalid token', () => {
    const req = { headers: { authorization: 'Bearer invalid.token.here' } } as AuthRequest
    const res = makeRes()
    const next = makeNext()

    verifyToken(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(401)
    expect(next).not.toHaveBeenCalled()
  })

  it('attaches req.user and calls next() for a valid token', () => {
    const payload = { id: 'user-1', email: 'a@b.com', role: 'member' }
    const token = generateToken(payload)
    const req = { headers: { authorization: `Bearer ${token}` } } as AuthRequest
    const res = makeRes()
    const next = makeNext()

    verifyToken(req, res, next)

    expect(next).toHaveBeenCalledTimes(1)
    expect(req.user).toBeDefined()
    expect(req.user!.id).toBe(payload.id)
    expect(req.user!.email).toBe(payload.email)
    expect(req.user!.role).toBe(payload.role)
  })

  it('attaches the correct id, email, role to req.user', () => {
    const payload = { id: 'admin-99', email: 'admin@mosque.com', role: 'admin' }
    const token = generateToken(payload)
    const req = { headers: { authorization: `Bearer ${token}` } } as AuthRequest
    const res = makeRes()
    const next = makeNext()

    verifyToken(req, res, next)

    expect(req.user!.id).toBe('admin-99')
    expect(req.user!.email).toBe('admin@mosque.com')
    expect(req.user!.role).toBe('admin')
  })
})

describe('roleCheck middleware', () => {
  const makeAuthedReq = (role: string): AuthRequest =>
    ({ headers: {}, user: { id: 'u1', email: 'x@y.com', role } } as AuthRequest)

  it('calls next() when user role is in the allowed list', () => {
    const req = makeAuthedReq('admin')
    const res = makeRes()
    const next = makeNext()

    roleCheck(['admin', 'finance'])(req, res, next)

    expect(next).toHaveBeenCalledTimes(1)
    expect(res.status).not.toHaveBeenCalled()
  })

  it('returns 403 when role is not in the allowed list', () => {
    const req = makeAuthedReq('member')
    const res = makeRes()
    const next = makeNext()

    roleCheck(['admin'])(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(403)
    expect(next).not.toHaveBeenCalled()
  })

  it('returns 401 when req.user is undefined', () => {
    const req = { headers: {} } as AuthRequest
    const res = makeRes()
    const next = makeNext()

    roleCheck(['admin'])(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(401)
    expect(next).not.toHaveBeenCalled()
  })

  it('works with multiple allowed roles', () => {
    const req = makeAuthedReq('finance')
    const res = makeRes()
    const next = makeNext()

    roleCheck(['admin', 'finance', 'imam'])(req, res, next)

    expect(next).toHaveBeenCalledTimes(1)
  })

  it('denies guest role when only admin allowed', () => {
    const req = makeAuthedReq('guest')
    const res = makeRes()
    const next = makeNext()

    roleCheck(['admin'])(req, res, next)

    expect((res.status as jest.Mock).mock.calls[0][0]).toBe(403)
  })
})
