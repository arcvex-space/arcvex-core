import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }))
vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))

const VALID_ID = '507f1f77bcf86cd799439011'
const ADMIN_ID = '507f1f77bcf86cd799439000'

const mockToJSON = vi.fn()
const mockUserFindById = vi.fn()
const mockUserFindByIdAndUpdate = vi.fn()

vi.mock('@/models/User', () => ({
  default: {
    findById: mockUserFindById,
    findByIdAndUpdate: mockUserFindByIdAndUpdate,
  },
}))

import { auth } from '@/lib/auth'
import { GET, PATCH, DELETE } from '@/app/api/users/[id]/route'

const ADMIN_SESSION = {
  user: { id: ADMIN_ID, roles: [{ name: 'admin', permissions: ['*'] }] },
}

const MOCK_USER_DOC = {
  _id: VALID_ID,
  name: 'Target User',
  email: 'target@example.com',
  toJSON: () => ({ _id: VALID_ID, name: 'Target User', email: 'target@example.com' }),
}

describe('GET /api/users/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('id inválido → 404', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await GET(new Request('http://localhost'), { params: { id: 'invalid-id' } })
    expect(res.status).toBe(404)
  })

  it('id válido inexistente → 404', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockUserFindById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(null),
    })
    const res = await GET(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(404)
  })

  it('id válido existente (admin) → 200', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockUserFindById.mockReturnValue({
      populate: vi.fn().mockResolvedValue(MOCK_USER_DOC),
    })
    const res = await GET(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await GET(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(401)
  })
})

describe('PATCH /api/users/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('admin, dados válidos → 200', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockUserFindByIdAndUpdate.mockReturnValue({
      populate: vi.fn().mockResolvedValue({
        ...MOCK_USER_DOC,
        name: 'Updated Name',
        toJSON: () => ({ _id: VALID_ID, name: 'Updated Name' }),
      }),
    })

    const req = new Request('http://localhost', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Updated Name' }),
    })
    const res = await PATCH(req, { params: { id: VALID_ID } })
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
  })

  it('id inválido → 404', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const req = new Request('http://localhost', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Name' }),
    })
    const res = await PATCH(req, { params: { id: 'invalid' } })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/users/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('DELETE id válido (admin) → 200, isActive: false (soft delete)', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockUserFindByIdAndUpdate.mockResolvedValue({
      _id: { toString: () => VALID_ID },
      isActive: false,
    })

    const res = await DELETE(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.data.isActive).toBe(false)
  })

  it('DELETE próprio id → 400, code: SELF_DELETE', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await DELETE(new Request('http://localhost'), { params: { id: ADMIN_ID } })
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error.code).toBe('SELF_DELETE')
  })

  it('DELETE sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await DELETE(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(401)
  })

  it('DELETE id inexistente → 404', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockUserFindByIdAndUpdate.mockResolvedValue(null)
    const res = await DELETE(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(404)
  })
})
