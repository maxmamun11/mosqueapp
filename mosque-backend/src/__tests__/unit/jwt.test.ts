import { generateToken, verifyToken } from '../../utils/jwt'
import jwt from 'jsonwebtoken'

const TEST_SECRET = 'test-secret-key-for-jest'

const sampleUser = { id: 'user-123', email: 'test@example.com', role: 'member' }

describe('generateToken', () => {
  it('returns a string', () => {
    const token = generateToken(sampleUser)
    expect(typeof token).toBe('string')
    expect(token.length).toBeGreaterThan(0)
  })

  it('decodes to correct id, email, role', () => {
    const token = generateToken(sampleUser)
    const decoded = jwt.verify(token, TEST_SECRET) as jwt.JwtPayload
    expect(decoded.id).toBe(sampleUser.id)
    expect(decoded.email).toBe(sampleUser.email)
    expect(decoded.role).toBe(sampleUser.role)
  })

  it('token expires in ~7 days', () => {
    const before = Math.floor(Date.now() / 1000)
    const token = generateToken(sampleUser)
    const decoded = jwt.decode(token) as jwt.JwtPayload
    const sevenDaysSeconds = 7 * 24 * 60 * 60
    expect(decoded.exp).toBeGreaterThanOrEqual(before + sevenDaysSeconds - 5)
    expect(decoded.exp).toBeLessThanOrEqual(before + sevenDaysSeconds + 5)
  })

  it('a token signed with a different secret fails verification', () => {
    const token = jwt.sign(sampleUser, 'wrong-secret')
    expect(() => verifyToken(token)).toThrow('Invalid token')
  })
})

describe('verifyToken', () => {
  it('returns decoded payload for a valid token', () => {
    const token = generateToken(sampleUser)
    const decoded = verifyToken(token) as jwt.JwtPayload
    expect(decoded.id).toBe(sampleUser.id)
    expect(decoded.email).toBe(sampleUser.email)
    expect(decoded.role).toBe(sampleUser.role)
  })

  it('throws for a tampered token', () => {
    const token = generateToken(sampleUser)
    const tampered = token.slice(0, -5) + 'XXXXX'
    expect(() => verifyToken(tampered)).toThrow('Invalid token')
  })

  it('throws for an already-expired token', () => {
    const expired = jwt.sign(sampleUser, TEST_SECRET, { expiresIn: -1 })
    expect(() => verifyToken(expired)).toThrow('Invalid token')
  })

  it('throws for a garbage string', () => {
    expect(() => verifyToken('not.a.token')).toThrow('Invalid token')
  })

  it('throws for an empty string', () => {
    expect(() => verifyToken('')).toThrow('Invalid token')
  })
})
