import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))
vi.mock('@/lib/crypto', () => ({ hashPassword: vi.fn().mockResolvedValue('hashed_password') }))
vi.mock('@/lib/ratelimit', () => ({
  checkRateLimit: vi.fn(),
  getRegisterLimiter: vi.fn(),
}))

const mockUserFindOne = vi.fn()
const mockUserCreate = vi.fn()
const mockRoleFindOne = vi.fn()

vi.mock('@/models/User', () => ({
  default: {
    findOne: mockUserFindOne,
    create: mockUserCreate,
  },
}))

vi.mock('@/models/Role', () => ({
  default: {
    findOne: mockRoleFindOne,
  },
}))

import { POST } from '@/app/api/auth/register/route'

function makeRequest(body, contentType = 'application/json') {
  return new Request('http://localhost/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

describe('POST /api/auth/register', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUserFindOne.mockResolvedValue(null)
    mockRoleFindOne.mockResolvedValue({ _id: 'role-id-123' })
    mockUserCreate.mockResolvedValue({
      _id: { toString: () => 'user-id-123' },
      name: 'Test User',
      email: 'test@example.com',
    })
  })

  it('body válido → 201, success: true', async () => {
    const req = makeRequest({
      name: 'Test User',
      email: 'test@example.com',
      password: 'Secure1!pass',
    })
    const res = await POST(req)
    expect(res.status).toBe(201)
    const data = await res.json()
    expect(data.success).toBe(true)
    expect(data.data.email).toBe('test@example.com')
  })

  it('JSON inválido → 400', async () => {
    const req = new Request('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'not-valid-json',
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error.code).toBe('INVALID_JSON')
  })

  it('email inválido → 422', async () => {
    const req = makeRequest({
      name: 'Test User',
      email: 'not-an-email',
      password: 'Secure1!pass',
    })
    const res = await POST(req)
    expect(res.status).toBe(422)
    const data = await res.json()
    expect(data.error.code).toBe('VALIDATION_ERROR')
  })

  it('senha fraca → 422, error.field === "password"', async () => {
    const req = makeRequest({
      name: 'Test User',
      email: 'test@example.com',
      password: 'weak',
    })
    const res = await POST(req)
    expect(res.status).toBe(422)
    const data = await res.json()
    expect(data.error.code).toBe('VALIDATION_ERROR')
    expect(data.error.field).toBe('password')
  })

  it('email duplicado (findOne retorna usuário) → 409, code: EMAIL_EXISTS', async () => {
    mockUserFindOne.mockResolvedValue({ _id: 'existing-id', email: 'test@example.com' })
    const req = makeRequest({
      name: 'Test User',
      email: 'test@example.com',
      password: 'Secure1!pass',
    })
    const res = await POST(req)
    expect(res.status).toBe(409)
    const data = await res.json()
    expect(data.error.code).toBe('EMAIL_EXISTS')
  })

  it('sem name → 422', async () => {
    const req = makeRequest({
      email: 'test@example.com',
      password: 'Secure1!pass',
    })
    const res = await POST(req)
    expect(res.status).toBe(422)
  })
})
