import { connectDB } from '@/lib/db'
import { acceptInviteSchema } from '@/lib/validations'
import { ok, err, validationError } from '@/lib/api-helpers'
import { hashPassword } from '@/lib/crypto'

export async function POST(request) {
  const body = await request.json().catch(() => null)
  const parsed = acceptInviteSchema.safeParse(body ?? {})
  if (!parsed.success) return validationError(parsed.error)

  const { token, password } = parsed.data

  await connectDB()
  const { default: User } = await import('@/models/User')

  const user = await User.findOne({
    inviteToken: token,
    inviteTokenExpiresAt: { $gt: new Date() },
  }).select('+inviteToken +inviteTokenExpiresAt')

  if (!user) return err(400, 'INVALID_TOKEN', 'Convite inválido ou expirado')

  user.passwordHash = await hashPassword(password)
  user.isActive = true
  user.inviteToken = null
  user.inviteTokenExpiresAt = null
  await user.save()

  return ok({ id: user._id.toString(), email: user.email })
}
