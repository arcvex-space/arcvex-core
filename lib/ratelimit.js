import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

let redis
let loginLimiter
let registerLimiter
let apiLimiter

function getRedis() {
  if (!redis) {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      return null
    }
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    })
  }
  return redis
}

function getLoginLimiter() {
  const r = getRedis()
  if (!r) return null
  if (!loginLimiter) {
    loginLimiter = new Ratelimit({ redis: r, limiter: Ratelimit.slidingWindow(5, '15m') })
  }
  return loginLimiter
}

function getRegisterLimiter() {
  const r = getRedis()
  if (!r) return null
  if (!registerLimiter) {
    registerLimiter = new Ratelimit({ redis: r, limiter: Ratelimit.slidingWindow(3, '1h') })
  }
  return registerLimiter
}

function getApiLimiter() {
  const r = getRedis()
  if (!r) return null
  if (!apiLimiter) {
    apiLimiter = new Ratelimit({ redis: r, limiter: Ratelimit.slidingWindow(60, '1m') })
  }
  return apiLimiter
}

export async function checkRateLimit(limiterFn, key) {
  const limiter = limiterFn()
  if (!limiter) return

  const { success, reset } = await limiter.limit(key)
  if (!success) {
    const retryAfter = Math.ceil((reset - Date.now()) / 1000)
    const err = new Error('Muitas tentativas. Tente novamente mais tarde.')
    err.code = 'RATE_LIMITED'
    err.retryAfter = retryAfter
    throw err
  }
}

export { getLoginLimiter, getRegisterLimiter, getApiLimiter }
