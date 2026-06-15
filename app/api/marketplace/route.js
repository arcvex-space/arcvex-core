import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { ok, unauthorized, isAdmin, rateLimited } from '@/lib/api-helpers'
import { fetchRegistry, clearRegistryCache } from '@/core/modules/installer'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { bootPermissions } from '@/lib/boot'

export async function GET(request) {
  const session = await auth()
  if (!session) return unauthorized()

  try {
    await checkRateLimit(getApiLimiter, `api:${session.user.id}`)
  } catch (e) {
    return rateLimited(e.retryAfter)
  }

  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const tag      = searchParams.get('tag')

  await connectDB()
  bootPermissions()

  const { default: UserModule } = await import('@/models/UserModule')

  const [registryModules, userModules] = await Promise.all([
    fetchRegistry(),
    UserModule.find({ userId: session.user.id }, 'moduleId').lean(),
  ])

  const installedSet = new Set(userModules.map(m => m.moduleId))

  let modules = registryModules.map(m => ({
    ...m,
    installed: installedSet.has(m.id),
  }))

  if (category) modules = modules.filter(m => m.category === category)
  if (tag)      modules = modules.filter(m => m.tags?.includes(tag))

  return ok(modules, { total: modules.length, cachedAt: new Date().toISOString() })
}

export async function POST(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) {
    const { forbidden } = await import('@/lib/api-helpers')
    return forbidden()
  }

  clearRegistryCache()
  const modules = await fetchRegistry()
  return ok(modules, { refreshedAt: new Date().toISOString() })
}
