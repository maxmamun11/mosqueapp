import request from 'supertest'
import { createTestApp } from '../helpers/createApp'
import { prisma } from '../../__mocks__/prisma'

const app = createTestApp()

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

beforeEach(() => {
  jest.resetAllMocks()
})

describe('POST /api/auth/register', () => {
  it('returns 400 when email is missing', async () => {
    const res = await request(app).post('/api/auth/register').send({ password: 'pass123', full_name: 'Test' })
    expect(res.status).toBe(400)
  })

  it('returns 400 when password is shorter than 6 characters', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'a@b.com', password: 'abc', full_name: 'Test' })
    expect(res.status).toBe(400)
  })

  it('returns 400 when full_name is missing', async () => {
    const res = await request(app).post('/api/auth/register').send({ email: 'a@b.com', password: 'pass123' })
    expect(res.status).toBe(400)
  })

  it('returns 400 when body is empty', async () => {
    const res = await request(app).post('/api/auth/register').send({})
    expect(res.status).toBe(400)
  })

  it('returns 409 when email is already registered', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(existingUser)

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'taken@example.com', password: 'pass123', full_name: 'Someone' })

    expect(res.status).toBe(409)
    expect(res.body).toMatchObject({ error: 'Email already registered' })
  })

  it('returns 201 with user payload on success', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)
    ;(prisma.user.create as jest.Mock).mockResolvedValue({
      id: 'new-1',
      email: 'fresh@example.com',
      fullName: 'Fresh User',
      role: 'member',
    })

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'fresh@example.com', password: 'pass123', full_name: 'Fresh User' })

    expect(res.status).toBe(201)
    expect(res.body.id).toBe('new-1')
    expect(res.body.email).toBe('fresh@example.com')
    expect(res.body.full_name).toBe('Fresh User')
    expect(res.body.role).toBe('member')
  })

  it('does not include passwordHash in the response body', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)
    ;(prisma.user.create as jest.Mock).mockResolvedValue({
      id: 'new-2',
      email: 'x@y.com',
      fullName: 'X Y',
      role: 'member',
    })

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'x@y.com', password: 'pass123', full_name: 'X Y' })

    expect(res.body.passwordHash).toBeUndefined()
    expect(res.body.password).toBeUndefined()
  })
})

describe('POST /api/auth/login', () => {
  it('returns 400 when email is missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ password: 'pass123' })
    expect(res.status).toBe(400)
  })

  it('returns 400 when password is missing', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.com' })
    expect(res.status).toBe(400)
  })

  it('returns 400 when body is empty', async () => {
    const res = await request(app).post('/api/auth/login').send({})
    expect(res.status).toBe(400)
  })

  it('returns 401 for an unknown email', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'unknown@example.com', password: 'pass123' })

    expect(res.status).toBe(401)
    expect(res.body).toMatchObject({ error: 'Invalid email or password' })
  })

  it('returns 401 for a wrong password', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(existingUser)

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'taken@example.com', password: 'wrongpassword' })

    expect(res.status).toBe(401)
    expect(res.body).toMatchObject({ error: 'Invalid email or password' })
  })

  it('returns 200 with token and user on success', async () => {
    const { hashPassword } = await import('../../utils/password')
    const hash = await hashPassword('correctpassword')

    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...existingUser,
      passwordHash: hash,
    })

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'taken@example.com', password: 'correctpassword' })

    expect(res.status).toBe(200)
    expect(typeof res.body.token).toBe('string')
    expect(res.body.user.email).toBe('taken@example.com')
  }, 15000)

  it('token in response body is a valid JWT string (3 dot-separated parts)', async () => {
    const { hashPassword } = await import('../../utils/password')
    const hash = await hashPassword('mypassword')

    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({
      ...existingUser,
      passwordHash: hash,
    })

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'taken@example.com', password: 'mypassword' })

    expect(res.body.token.split('.')).toHaveLength(3)
  }, 15000)
})
