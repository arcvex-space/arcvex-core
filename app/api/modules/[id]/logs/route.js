import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { ok, unauthorized, forbidden, isAdmin } from '@/lib/api-helpers'

export async function GET(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const { id } = params

  await connectDB()
  const { default: ModuleLog } = await import('@/models/ModuleLog')

  const logs = await ModuleLog.find({ moduleId: id })
    .sort({ createdAt: -1 })
    .skip(0)
    .limit(50)
    .lean()

  return ok(logs)
}
