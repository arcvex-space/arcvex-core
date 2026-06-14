import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { assignRolesSchema, mongoIdSchema } from '@/lib/validations'
import { ok, unauthorized, forbidden, notFound, validationError, isAdmin } from '@/lib/api-helpers'

export async function POST(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const id = mongoIdSchema.safeParse((await params).id)
  if (!id.success) return notFound('Usuário')

  const body = await request.json().catch(() => null)
  const parsed = assignRolesSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  await connectDB()
  const { default: User } = await import('@/models/User')

  const user = await User.findByIdAndUpdate(
    id.data,
    { roles: parsed.data.roles },
    { new: true }
  ).populate('roles', 'name permissions')

  if (!user) return notFound('Usuário')
  return ok(user.toJSON())
}
