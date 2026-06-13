import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }))
vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))

const mockPopulate = vi.fn()
const mockLean = vi.fn()
const mockFindById = vi.fn()
const mockFindByIdAndUpdate = vi.fn()

vi.mock('@/models/User', () => ({
  default: {
    findById: mockFindById,
    findByIdAndUpdate: mockFindByIdAndUpdate,
  },
}))

import { auth } from '@/lib/auth'
import { GET, PATCH } from '@/app/api/users/me/route'

const SESSION = {
  user: { id: 'user-id-123', roles: [{ name: 'user', permissions: [] }] },
}

const MOCK_USER = {
  _id: 'user-id-123',
  name: 'Test User',
  email: 'test@example.com',
  roles: [{ name: 'user' }],
}

describe('GET /api/users/me', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await GET()
    expect(res.status).toBe(401)
  })

  it('com sessão → 200, retorna dados do user', async () => {
    auth.mockResolvedValue(SESSION)
    mockFindById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(MOCK_USER),
      }),
    })
    const res = await GET()
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
    expect(data.data).toEqual(MOCK_USER)
  })

  it('com sessão mas user não encontrado no DB → 401', async () => {
    auth.mockResolvedValue(SESSION)
    mockFindById.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      }),
    })
    const res = await GET()
    expect(res.status).toBe(401)
  })
})

describe('PATCH /api/users/me', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const req = new Request('http://localhost/api/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'New Name' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(401)
  })

  it('com sessão, dados válidos → 200', async () => {
    auth.mockResolvedValue(SESSION)
    const updatedUser = { ...MOCK_USER, name: 'New Name' }
    mockFindByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockResolvedValue({
        toJSON: () => updatedUser,
      }),
    })

    const req = new Request('http://localhost/api/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'New Name' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
  })

  it('com sessão, dados inválidos (avatar inválida) → 422', async () => {
    auth.mockResolvedValue(SESSION)
    const req = new Request('http://localhost/api/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar: 'not-a-url' }),
    })
    const res = await PATCH(req)
    expect(res.status).toBe(422)
  })
})
