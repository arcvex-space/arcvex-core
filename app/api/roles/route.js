import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { createRoleSchema } from '@/lib/validations'
import { ok, created, err, unauthorized, forbidden, validationError, isAdmin } from '@/lib/api-helpers'

export async function GET() {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  await connectDB()
  const { default: Role } = await import('@/models/Role')

  const roles = await Role.find().lean()
  return ok(roles)
}

export async function POST(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const body = await request.json().catch(() => null)
  if (!body) return err(400, 'INVALID_JSON', 'Body inválido')

  const parsed = createRoleSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  await connectDB()
  const { default: Role } = await import('@/models/Role')

  const exists = await Role.findOne({ name: parsed.data.name })
  if (exists) return err(409, 'ROLE_EXISTS', 'Role com este nome já existe', 'name')

  const role = await Role.create(parsed.data)
  return created(role.toJSON())
}
