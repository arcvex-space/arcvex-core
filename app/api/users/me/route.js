import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { updateUserSchema } from '@/lib/validations'
import { ok, unauthorized, validationError } from '@/lib/api-helpers'

export async function GET() {
  const session = await auth()
  if (!session) return unauthorized()

  await connectDB()
  const { default: User } = await import('@/models/User')

  const user = await User.findById(session.user.id).populate('roles', 'name permissions').lean()
  if (!user) return unauthorized()

  return ok(user)
}

export async function PATCH(request) {
  const session = await auth()
  if (!session) return unauthorized()

  const body = await request.json().catch(() => null)
  if (!body) return ok({})

  const parsed = updateUserSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  await connectDB()
  const { default: User } = await import('@/models/User')

  const user = await User.findByIdAndUpdate(
    session.user.id,
    { $set: parsed.data },
    { new: true }
  ).populate('roles', 'name permissions')

  return ok(user.toJSON())
}
