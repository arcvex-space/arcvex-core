import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }))
vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))

const VALID_ID = '507f1f77bcf86cd799439011'

const mockRoleFindOne = vi.fn()
const mockRoleFind = vi.fn()
const mockRoleCreate = vi.fn()
const mockRoleFindById = vi.fn()
const mockRoleFindByIdAndUpdate = vi.fn()
const mockDeleteOne = vi.fn()

vi.mock('@/models/Role', () => ({
  default: {
    find: mockRoleFind,
    findOne: mockRoleFindOne,
    create: mockRoleCreate,
    findById: mockRoleFindById,
    findByIdAndUpdate: mockRoleFindByIdAndUpdate,
  },
}))

import { auth } from '@/lib/auth'
import { GET as getRoles, POST as postRole } from '@/app/api/roles/route'
import { GET as getRoleById, PATCH as patchRole, DELETE as deleteRole } from '@/app/api/roles/[id]/route'

const ADMIN_SESSION = {
  user: { id: 'admin-id', roles: [{ name: 'admin', permissions: ['*'] }] },
}

const MOCK_ROLE = {
  _id: VALID_ID,
  name: 'editor',
  description: '',
  isSystem: false,
  permissions: [],
  toJSON: () => ({ _id: VALID_ID, name: 'editor', isSystem: false }),
  deleteOne: mockDeleteOne,
}

describe('GET /api/roles', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoleFind.mockReturnValue({ lean: vi.fn().mockResolvedValue([MOCK_ROLE]) })
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await getRoles()
    expect(res.status).toBe(401)
  })

  it('admin → 200', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await getRoles()
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
    expect(Array.isArray(data.data)).toBe(true)
  })
})

describe('POST /api/roles', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoleFindOne.mockResolvedValue(null)
    mockRoleCreate.mockResolvedValue({
      ...MOCK_ROLE,
      toJSON: () => ({ _id: VALID_ID, name: 'editor' }),
    })
  })

  it('POST válido → 201', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const req = new Request('http://localhost/api/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'editor', permissions: [] }),
    })
    const res = await postRole(req)
    expect(res.status).toBe(201)
    const data = await res.json()
    expect(data.success).toBe(true)
  })

  it('POST name duplicado → 409, code: ROLE_EXISTS', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockRoleFindOne.mockResolvedValue({ _id: 'existing', name: 'editor' })
    const req = new Request('http://localhost/api/roles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'editor' }),
    })
    const res = await postRole(req)
    expect(res.status).toBe(409)
    const data = await res.json()
    expect(data.error.code).toBe('ROLE_EXISTS')
  })
})

describe('GET /api/roles/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('GET id válido → 200', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockRoleFindById.mockReturnValue({ lean: vi.fn().mockResolvedValue(MOCK_ROLE) })
    const res = await getRoleById(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(200)
  })

  it('GET id inválido → 404', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await getRoleById(new Request('http://localhost'), { params: { id: 'bad-id' } })
    expect(res.status).toBe(404)
  })

  it('GET id inexistente → 404', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockRoleFindById.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) })
    const res = await getRoleById(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/roles/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('PATCH id válido → 200', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockRoleFindByIdAndUpdate.mockResolvedValue({
      ...MOCK_ROLE,
      description: 'Updated',
      toJSON: () => ({ _id: VALID_ID, name: 'editor', description: 'Updated' }),
    })
    const req = new Request('http://localhost', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: 'Updated' }),
    })
    const res = await patchRole(req, { params: { id: VALID_ID } })
    expect(res.status).toBe(200)
  })
})

describe('DELETE /api/roles/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDeleteOne.mockResolvedValue({})
  })

  it('DELETE não-system → 200', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockRoleFindById.mockResolvedValue({ ...MOCK_ROLE, isSystem: false, deleteOne: mockDeleteOne })
    const res = await deleteRole(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.data.deleted).toBe(true)
  })

  it('DELETE isSystem:true → 403, code: SYSTEM_ROLE', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockRoleFindById.mockResolvedValue({ ...MOCK_ROLE, isSystem: true, deleteOne: mockDeleteOne })
    const res = await deleteRole(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(403)
    const data = await res.json()
    expect(data.error.code).toBe('SYSTEM_ROLE')
  })

  it('DELETE id inválido → 404', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await deleteRole(new Request('http://localhost'), { params: { id: 'bad' } })
    expect(res.status).toBe(404)
  })

  it('DELETE sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await deleteRole(new Request('http://localhost'), { params: { id: VALID_ID } })
    expect(res.status).toBe(401)
  })
})
