import { connectDB } from '@/lib/db'
import { forgotPasswordSchema } from '@/lib/validations'
import { checkRateLimit, getRegisterLimiter } from '@/lib/ratelimit'
import { ok, err, validationError, rateLimited, getIP } from '@/lib/api-helpers'
import { randomUUID } from 'crypto'

const ALWAYS_OK = { message: 'Se o email existir, você receberá o link em breve.' }

export async function POST(request) {
  const ip = getIP(request)

  try {
    await checkRateLimit(getRegisterLimiter, `forgot:${ip}`)
  } catch {
    return rateLimited(3600)
  }

  const body = await request.json().catch(() => null)
  if (!body) return ok(ALWAYS_OK)

  const parsed = forgotPasswordSchema.safeParse(body)
  if (!parsed.success) return ok(ALWAYS_OK)

  await connectDB()
  const { default: User } = await import('@/models/User')

  const user = await User.findOne({ email: parsed.data.email, isActive: true })

  if (user) {
    const token = randomUUID()
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hora

    await User.findByIdAndUpdate(user._id, {
      resetToken: token,
      resetTokenExpiresAt: expiresAt,
    })

    // TODO (Fase 6): enviar email com link /reset-password/[token]
    console.log(`[forgot-password] token para ${user.email}: ${token}`)
  }

  // Sempre retorna 200 — não revela se email existe
  return ok(ALWAYS_OK)
}
