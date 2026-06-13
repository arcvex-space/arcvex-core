import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))
vi.mock('@/lib/crypto', () => ({ hashPassword: vi.fn().mockResolvedValue('new_hashed_password') }))
vi.mock('@/models/User', () => {
  const mockSelect = vi.fn()
  const mockFindOne = vi.fn(() => ({ select: mockSelect }))
  const mockFindByIdAndUpdate = vi.fn()
  return {
    default: {
      findOne: mockFindOne,
      findByIdAndUpdate: mockFindByIdAndUpdate,
      __mockSelect: mockSelect,
    },
  }
})

import { POST } from '@/app/api/auth/reset-password/route'
import User from '@/models/User'

function makeRequest(body) {
  return new Request('http://localhost/api/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const VALID_TOKEN = '550e8400-e29b-41d4-a716-446655440000'
const VALID_PASSWORD = 'NewPass1!secure'

describe('POST /api/auth/reset-password', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    User.findByIdAndUpdate.mockResolvedValue({})
  })

  it('token e senha válidos, user encontrado → 200', async () => {
    User.__mockSelect.mockResolvedValue({ _id: 'user-id', email: 'user@test.com' })
    const req = makeRequest({ token: VALID_TOKEN, password: VALID_PASSWORD })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
  })

  it('token não encontrado (findOne retorna null) → 400, code: INVALID_TOKEN', async () => {
    User.__mockSelect.mockResolvedValue(null)
    const req = makeRequest({ token: VALID_TOKEN, password: VALID_PASSWORD })
    const res = await POST(req)
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error.code).toBe('INVALID_TOKEN')
  })

  it('senha fraca → 422', async () => {
    const req = makeRequest({ token: VALID_TOKEN, password: 'weak' })
    const res = await POST(req)
    expect(res.status).toBe(422)
    const data = await res.json()
    expect(data.error.code).toBe('VALIDATION_ERROR')
  })

  it('token inválido (não UUID) → 422', async () => {
    const req = makeRequest({ token: 'not-a-uuid', password: VALID_PASSWORD })
    const res = await POST(req)
    expect(res.status).toBe(422)
  })

  it('JSON inválido → 400', async () => {
    const req = new Request('http://localhost/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'invalid-json',
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('após sucesso: verifica que resetToken/resetTokenExpiresAt são limpos', async () => {
    User.__mockSelect.mockResolvedValue({ _id: 'user-id', email: 'user@test.com' })
    const req = makeRequest({ token: VALID_TOKEN, password: VALID_PASSWORD })
    await POST(req)

    expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
      'user-id',
      expect.objectContaining({
        resetToken: null,
        resetTokenExpiresAt: null,
      })
    )
  })
})
