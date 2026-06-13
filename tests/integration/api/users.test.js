import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }))
vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))
vi.mock('@/lib/crypto', () => ({ hashPassword: vi.fn().mockResolvedValue('hashed') }))

vi.mock('@/models/User', () => {
  const mockLean = vi.fn()
  const mockLimit = vi.fn(() => ({ lean: mockLean }))
  const mockSkip = vi.fn(() => ({ limit: mockLimit }))
  const mockPopulate2 = vi.fn(() => ({ skip: mockSkip }))
  const mockFind = vi.fn(() => ({ populate: mockPopulate2 }))
  const mockFindOne = vi.fn()
  const mockCreate = vi.fn()
  const mockCountDocuments = vi.fn()
  return {
    default: {
      find: mockFind,
      findOne: mockFindOne,
      create: mockCreate,
      countDocuments: mockCountDocuments,
      __mockLean: mockLean,
      __mockCountDocuments: mockCountDocuments,
      __mockFindOne: mockFindOne,
      __mockCreate: mockCreate,
    },
  }
})

vi.mock('@/models/Role', () => ({
  default: {
    findOne: vi.fn(),
  },
}))

import { auth } from '@/lib/auth'
import { GET, POST } from '@/app/api/users/route'
import User from '@/models/User'
import Role from '@/models/Role'

const ADMIN_SESSION = {
  user: { id: 'admin-id', roles: [{ name: 'admin', permissions: ['*'] }] },
}

const USER_SESSION = {
  user: { id: 'user-id', roles: [{ name: 'user', permissions: [] }] },
}

function makeGETRequest(params = '') {
  return new Request(`http://localhost/api/users${params ? '?' + params : ''}`)
}

function makePOSTRequest(body) {
  return new Request('http://localhost/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('GET /api/users', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    User.__mockLean.mockResolvedValue([])
    User.__mockCountDocuments.mockResolvedValue(0)
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await GET(makeGETRequest())
    expect(res.status).toBe(401)
  })

  it('sessão não-admin → 403', async () => {
    auth.mockResolvedValue(USER_SESSION)
    const res = await GET(makeGETRequest())
    expect(res.status).toBe(403)
  })

  it('sessão admin → 200, data é array', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    User.__mockLean.mockResolvedValue([{ _id: '1', name: 'User 1' }])
    User.__mockCountDocuments.mockResolvedValue(1)
    const res = await GET(makeGETRequest())
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
    expect(Array.isArray(data.data)).toBe(true)
  })
})

describe('POST /api/users', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    User.__mockFindOne.mockResolvedValue(null)
    Role.findOne.mockResolvedValue({ _id: 'role-id' })
    User.__mockCreate.mockResolvedValue({
      _id: { toString: () => 'new-user-id' },
      name: 'New User',
      email: 'newuser@example.com',
      populate: vi.fn().mockResolvedValue({
        toJSON: () => ({ id: 'new-user-id', name: 'New User', email: 'newuser@example.com' }),
      }),
    })
  })

  it('não-admin → 403', async () => {
    auth.mockResolvedValue(USER_SESSION)
    const res = await POST(makePOSTRequest({ name: 'Test', email: 'test@test.com', password: 'Secure1!' }))
    expect(res.status).toBe(403)
  })

  it('dados inválidos → 422', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await POST(makePOSTRequest({ name: 'T', email: 'invalid', password: 'weak' }))
    expect(res.status).toBe(422)
  })

  it('admin, dados válidos → 201', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await POST(makePOSTRequest({
      name: 'New User',
      email: 'newuser@example.com',
      password: 'Secure1!pass',
    }))
    expect(res.status).toBe(201)
    const data = await res.json()
    expect(data.success).toBe(true)
  })
})
