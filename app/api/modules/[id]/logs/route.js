import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { ok, unauthorized, forbidden, isAdmin, rateLimited } from '@/lib/api-helpers'
import { hasPermission } from '@/core/permissions/check'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { bootPermissions } from '@/lib/boot'

export async function GET(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!hasPermission(session, 'modules:manage') && !isAdmin(session)) return forbidden()

  try {
    await checkRateLimit(getApiLimiter, `api:${session.user.id}`)
  } catch (e) {
    return rateLimited(e.retryAfter)
  }

  const { id } = await params

  await connectDB()
  bootPermissions()

  const { default: ModuleLog } = await import('@/models/ModuleLog')

  const logs = await ModuleLog.find({ moduleId: id })
    .sort({ createdAt: -1 })
    .skip(0)
    .limit(50)
    .lean()

  return ok(logs)
}
