import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))
vi.mock('@/lib/ratelimit', () => ({
  checkRateLimit: vi.fn(),
  getRegisterLimiter: vi.fn(),
}))

const mockUserFindOne = vi.fn()
const mockUserFindByIdAndUpdate = vi.fn()

vi.mock('@/models/User', () => ({
  default: {
    findOne: mockUserFindOne,
    findByIdAndUpdate: mockUserFindByIdAndUpdate,
  },
}))

import { POST } from '@/app/api/auth/forgot-password/route'

function makeRequest(body) {
  return new Request('http://localhost/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('POST /api/auth/forgot-password', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUserFindByIdAndUpdate.mockResolvedValue({})
  })

  it('email válido de usuário existente → 200', async () => {
    mockUserFindOne.mockResolvedValue({ _id: 'user-id', email: 'exists@example.com' })
    const req = makeRequest({ email: 'exists@example.com' })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
  })

  it('email de usuário inexistente → 200 (anti-enumeration)', async () => {
    mockUserFindOne.mockResolvedValue(null)
    const req = makeRequest({ email: 'notexists@example.com' })
    const res = await POST(req)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
  })

  it('email formato inválido → 200 (anti-enumeration, schema fail → ok)', async () => {
    const req = makeRequest({ email: 'not-an-email' })
    const res = await POST(req)
    // forgot-password retorna ok(ALWAYS_OK) mesmo com email inválido
    expect(res.status).toBe(200)
  })

  it('verifica que User.findByIdAndUpdate é chamado quando user existe', async () => {
    const userId = 'user-id-789'
    mockUserFindOne.mockResolvedValue({ _id: userId, email: 'exists@example.com' })
    mockUserFindByIdAndUpdate.mockResolvedValue({})

    const req = makeRequest({ email: 'exists@example.com' })
    await POST(req)

    expect(mockUserFindByIdAndUpdate).toHaveBeenCalledWith(
      userId,
      expect.objectContaining({
        resetToken: expect.any(String),
        resetTokenExpiresAt: expect.any(Date),
      })
    )
  })

  it('não chama findByIdAndUpdate quando usuário não existe', async () => {
    mockUserFindOne.mockResolvedValue(null)
    const req = makeRequest({ email: 'notexists@example.com' })
    await POST(req)
    expect(mockUserFindByIdAndUpdate).not.toHaveBeenCalled()
  })
})
