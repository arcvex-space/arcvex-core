import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { updateUserSchema, mongoIdSchema } from '@/lib/validations'
import { ok, err, unauthorized, forbidden, notFound, validationError, isAdmin } from '@/lib/api-helpers'

async function getUser(id) {
  const { default: User } = await import('@/models/User')
  return User.findById(id).populate('roles', 'name permissions')
}

export async function GET(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const id = mongoIdSchema.safeParse((await params).id)
  if (!id.success) return notFound('Usuário')

  await connectDB()
  const user = await getUser(id.data)
  if (!user) return notFound('Usuário')

  return ok(user.toJSON())
}

export async function PATCH(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const id = mongoIdSchema.safeParse((await params).id)
  if (!id.success) return notFound('Usuário')

  const body = await request.json().catch(() => null)
  if (!body) return ok({})

  const parsed = updateUserSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  await connectDB()
  const { default: User } = await import('@/models/User')

  const user = await User.findByIdAndUpdate(
    id.data,
    { $set: parsed.data },
    { new: true }
  ).populate('roles', 'name permissions')

  if (!user) return notFound('Usuário')
  return ok(user.toJSON())
}

export async function DELETE(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const id = mongoIdSchema.safeParse((await params).id)
  if (!id.success) return notFound('Usuário')

  if (id.data === session.user.id) {
    return err(400, 'SELF_DELETE', 'Você não pode deletar sua própria conta')
  }

  await connectDB()
  const { default: User } = await import('@/models/User')

  const user = await User.findByIdAndUpdate(id.data, { isActive: false }, { new: true })
  if (!user) return notFound('Usuário')

  return ok({ id: user._id.toString(), isActive: false })
}
