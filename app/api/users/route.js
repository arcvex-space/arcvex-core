import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { hashPassword } from '@/lib/crypto'
import { paginationSchema, createUserSchema } from '@/lib/validations'
import { ok, created, err, unauthorized, forbidden, validationError, isAdmin } from '@/lib/api-helpers'

export async function GET(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const { searchParams } = new URL(request.url)
  const parsed = paginationSchema.safeParse(Object.fromEntries(searchParams))
  if (!parsed.success) return validationError(parsed.error)

  const { page, limit, search } = parsed.data
  const skip = (page - 1) * limit

  await connectDB()
  const { default: User } = await import('@/models/User')

  const filter = search
    ? { $or: [
        { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
        { email: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
      ]}
    : {}

  const [users, total] = await Promise.all([
    User.find(filter).populate('roles', 'name permissions').skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ])

  return ok(users, { page, limit, total, pages: Math.ceil(total / limit) })
}

export async function POST(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const body = await request.json().catch(() => null)
  if (!body) return err(400, 'INVALID_JSON', 'Body inválido')

  const parsed = createUserSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  await connectDB()
  const { default: User } = await import('@/models/User')
  const { default: Role } = await import('@/models/Role')

  const exists = await User.findOne({ email: parsed.data.email })
  if (exists) return err(409, 'EMAIL_EXISTS', 'Email já cadastrado', 'email')

  const passwordHash = await hashPassword(parsed.data.password)
  const userRole = await Role.findOne({ name: 'user' })

  const user = await User.create({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash,
    roles: userRole ? [userRole._id] : [],
  })

  const populated = await user.populate('roles', 'name permissions')
  return created(populated.toJSON())
}
