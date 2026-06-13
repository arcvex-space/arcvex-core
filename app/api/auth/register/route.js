import { connectDB } from '@/lib/db'
import { hashPassword } from '@/lib/crypto'
import { registerSchema } from '@/lib/validations'
import { checkRateLimit, getRegisterLimiter } from '@/lib/ratelimit'
import { ok, created, err, validationError, rateLimited, getIP } from '@/lib/api-helpers'

export async function POST(request) {
  const ip = getIP(request)

  try {
    await checkRateLimit(getRegisterLimiter, `register:${ip}`)
  } catch {
    return rateLimited(3600)
  }

  const body = await request.json().catch(() => null)
  if (!body) return err(400, 'INVALID_JSON', 'Body inválido')

  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  await connectDB()
  const { default: User } = await import('@/models/User')
  const { default: Role } = await import('@/models/Role')

  const exists = await User.findOne({ email: parsed.data.email })
  if (exists) return err(409, 'EMAIL_EXISTS', 'Este email já está cadastrado', 'email')

  const passwordHash = await hashPassword(parsed.data.password)

  const userRole = await Role.findOne({ name: 'user' })

  const user = await User.create({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash,
    roles: userRole ? [userRole._id] : [],
  })

  return created({
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  })
}
