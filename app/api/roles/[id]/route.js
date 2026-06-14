import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { updateRoleSchema, mongoIdSchema } from '@/lib/validations'
import { ok, err, unauthorized, forbidden, notFound, validationError, isAdmin } from '@/lib/api-helpers'

export async function GET(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const id = mongoIdSchema.safeParse((await params).id)
  if (!id.success) return notFound('Role')

  await connectDB()
  const { default: Role } = await import('@/models/Role')

  const role = await Role.findById(id.data).lean()
  if (!role) return notFound('Role')

  return ok(role)
}

export async function PATCH(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const id = mongoIdSchema.safeParse((await params).id)
  if (!id.success) return notFound('Role')

  const body = await request.json().catch(() => null)
  const parsed = updateRoleSchema.safeParse(body ?? {})
  if (!parsed.success) return validationError(parsed.error)

  await connectDB()
  const { default: Role } = await import('@/models/Role')

  const role = await Role.findByIdAndUpdate(
    id.data,
    { $set: parsed.data },
    { new: true }
  )

  if (!role) return notFound('Role')
  return ok(role.toJSON())
}

export async function DELETE(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const id = mongoIdSchema.safeParse((await params).id)
  if (!id.success) return notFound('Role')

  await connectDB()
  const { default: Role } = await import('@/models/Role')

  const role = await Role.findById(id.data)
  if (!role) return notFound('Role')

  if (role.isSystem) {
    return err(403, 'SYSTEM_ROLE', 'Roles do sistema não podem ser deletadas')
  }

  await role.deleteOne()
  return ok({ id: id.data, deleted: true })
}
