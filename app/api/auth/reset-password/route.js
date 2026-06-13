import { connectDB } from '@/lib/db'
import { hashPassword } from '@/lib/crypto'
import { resetPasswordSchema } from '@/lib/validations'
import { ok, err, validationError } from '@/lib/api-helpers'

export async function POST(request) {
  const body = await request.json().catch(() => null)
  if (!body) return err(400, 'INVALID_JSON', 'Body inválido')

  const parsed = resetPasswordSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  await connectDB()
  const { default: User } = await import('@/models/User')

  const user = await User.findOne({
    resetToken: parsed.data.token,
    resetTokenExpiresAt: { $gt: new Date() },
    isActive: true,
  }).select('+resetToken +resetTokenExpiresAt')

  if (!user) {
    return err(400, 'INVALID_TOKEN', 'Token inválido ou expirado.')
  }

  const passwordHash = await hashPassword(parsed.data.password)

  await User.findByIdAndUpdate(user._id, {
    passwordHash,
    resetToken: null,
    resetTokenExpiresAt: null,
  })

  return ok({ message: 'Senha redefinida com sucesso.' })
}
