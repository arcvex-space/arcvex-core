import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockLimit = vi.fn()
const mockRatelimitInstance = { limit: mockLimit }

vi.mock('@upstash/redis', () => ({
  Redis: class MockRedis {
    constructor() {}
  },
}))

vi.mock('@upstash/ratelimit', () => ({
  Ratelimit: class MockRatelimit {
    constructor() {
      return mockRatelimitInstance
    }
    static slidingWindow() {}
  },
}))

describe('ratelimit', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    // Clear env vars
    delete process.env.UPSTASH_REDIS_REST_URL
    delete process.env.UPSTASH_REDIS_REST_TOKEN
  })

  describe('sem env vars Upstash', () => {
    it('getLoginLimiter retorna null', async () => {
      const { getLoginLimiter } = await import('@/lib/ratelimit')
      expect(getLoginLimiter()).toBeNull()
    })

    it('getRegisterLimiter retorna null', async () => {
      const { getRegisterLimiter } = await import('@/lib/ratelimit')
      expect(getRegisterLimiter()).toBeNull()
    })

    it('getApiLimiter retorna null', async () => {
      const { getApiLimiter } = await import('@/lib/ratelimit')
      expect(getApiLimiter()).toBeNull()
    })
  })

  describe('com env vars Upstash', () => {
    beforeEach(() => {
      process.env.UPSTASH_REDIS_REST_URL = 'https://redis.example.com'
      process.env.UPSTASH_REDIS_REST_TOKEN = 'token123'
    })

    it('getLoginLimiter retorna instância de Ratelimit', async () => {
      const { getLoginLimiter } = await import('@/lib/ratelimit')
      const limiter = getLoginLimiter()
      expect(limiter).not.toBeNull()
      expect(limiter).toBe(mockRatelimitInstance)
    })
  })

  describe('checkRateLimit', () => {
    it('não lança com limiterFn retornando null', async () => {
      const { checkRateLimit } = await import('@/lib/ratelimit')
      await expect(checkRateLimit(() => null, 'key')).resolves.toBeUndefined()
    })

    it('não lança quando limiter retorna success:true', async () => {
      mockLimit.mockResolvedValue({ success: true, reset: Date.now() + 60000 })
      const { checkRateLimit } = await import('@/lib/ratelimit')
      await expect(checkRateLimit(() => mockRatelimitInstance, 'key')).resolves.toBeUndefined()
    })

    it('lança erro com code RATE_LIMITED quando limiter retorna success:false', async () => {
      mockLimit.mockResolvedValue({ success: false, reset: Date.now() + 60000 })
      const { checkRateLimit } = await import('@/lib/ratelimit')
      try {
        await checkRateLimit(() => mockRatelimitInstance, 'key')
        expect.fail('Deveria ter lançado')
      } catch (e) {
        expect(e.code).toBe('RATE_LIMITED')
        expect(e.message).toContain('Muitas tentativas')
      }
    })
  })
})
