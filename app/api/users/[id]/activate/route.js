import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { mongoIdSchema } from '@/lib/validations'
import { ok, err, unauthorized, forbidden, notFound, validationError, isAdmin } from '@/lib/api-helpers'

export async function PATCH(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const id = mongoIdSchema.safeParse((await params).id)
  if (!id.success) return notFound('Usuário')

  if (id.data === session.user.id) {
    return err(400, 'SELF_DEACTIVATE', 'Você não pode alterar o status da sua própria conta')
  }

  const body = await request.json().catch(() => null)
  const isActive = body?.isActive
  if (typeof isActive !== 'boolean') {
    return err(400, 'INVALID_BODY', 'Campo isActive (boolean) obrigatório')
  }

  await connectDB()
  const { default: User } = await import('@/models/User')

  const user = await User.findByIdAndUpdate(
    id.data,
    { isActive },
    { new: true }
  ).populate('roles', 'name permissions')

  if (!user) return notFound('Usuário')
  return ok(user.toJSON())
}
