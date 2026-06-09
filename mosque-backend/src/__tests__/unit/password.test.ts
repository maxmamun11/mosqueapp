import { hashPassword, comparePassword } from '../../utils/password'

jest.setTimeout(15000)

describe('hashPassword', () => {
  it('returns a string', async () => {
    const hash = await hashPassword('mysecret')
    expect(typeof hash).toBe('string')
  })

  it('returns a bcrypt hash (starts with $2a$ or $2b$)', async () => {
    const hash = await hashPassword('mysecret')
    expect(hash.startsWith('$2a$') || hash.startsWith('$2b$')).toBe(true)
  })

  it('generates different hashes for the same input (salting)', async () => {
    const hash1 = await hashPassword('samepassword')
    const hash2 = await hashPassword('samepassword')
    expect(hash1).not.toBe(hash2)
  })

  it('hash is not equal to the plain text', async () => {
    const plain = 'plainpassword'
    const hash = await hashPassword(plain)
    expect(hash).not.toBe(plain)
  })
})

describe('comparePassword', () => {
  let storedHash: string

  beforeAll(async () => {
    storedHash = await hashPassword('correct-password')
  })

  it('returns true for the correct password', async () => {
    const result = await comparePassword('correct-password', storedHash)
    expect(result).toBe(true)
  })

  it('returns false for a wrong password', async () => {
    const result = await comparePassword('wrong-password', storedHash)
    expect(result).toBe(false)
  })

  it('returns false for an empty string', async () => {
    const result = await comparePassword('', storedHash)
    expect(result).toBe(false)
  })

  it('returns false for a hash that does not match', async () => {
    const otherHash = await hashPassword('other-password')
    const result = await comparePassword('correct-password', otherHash)
    expect(result).toBe(false)
  })
})
