import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { inviteUserSchema } from '@/lib/validations'
import { ok, err, unauthorized, forbidden, validationError, isAdmin } from '@/lib/api-helpers'
import { randomUUID } from 'crypto'

export async function POST(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const body = await request.json().catch(() => null)
  const parsed = inviteUserSchema.safeParse(body ?? {})
  if (!parsed.success) return validationError(parsed.error)

  await connectDB()
  const { default: User } = await import('@/models/User')
  const { default: Role } = await import('@/models/Role')

  const existing = await User.findOne({ email: parsed.data.email })
  if (existing) return err(409, 'EMAIL_IN_USE', 'Email já cadastrado')

  const userRole = await Role.findOne({ name: 'user' })

  const inviteToken = randomUUID()
  const inviteTokenExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000)

  const user = await User.create({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash: 'INVITE_PENDING',
    isActive: false,
    roles: userRole ? [userRole._id] : [],
    inviteToken,
    inviteTokenExpiresAt,
    invitedBy: session.user.id,
  })

  // TODO Fase 4: enviar email com link /invite/[token]
  console.log(`[INVITE] ${parsed.data.email} → /invite/${inviteToken}`)

  return ok({ id: user._id.toString(), email: user.email, inviteToken }, 201)
}
