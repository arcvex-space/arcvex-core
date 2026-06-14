import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { ok, unauthorized, forbidden, isAdmin, rateLimited } from '@/lib/api-helpers'
import { fetchRegistry, clearRegistryCache } from '@/core/modules/installer'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { bootPermissions } from '@/lib/boot'

export async function GET(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  try {
    await checkRateLimit(getApiLimiter, `api:${session.user.id}`)
  } catch (e) {
    return rateLimited(e.retryAfter)
  }

  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const tag = searchParams.get('tag')

  await connectDB()
  bootPermissions()

  const { default: Module } = await import('@/models/Module')
  const [registryModules, installedModules] = await Promise.all([
    fetchRegistry(),
    Module.find({}, 'id version'),
  ])

  const installedMap = new Map(installedModules.map(m => [m.id, m.version]))

  let modules = registryModules.map(m => ({
    ...m,
    installed: installedMap.has(m.id),
    installedVersion: installedMap.get(m.id) ?? null,
  }))

  if (category) modules = modules.filter(m => m.category === category)
  if (tag) modules = modules.filter(m => m.tags?.includes(tag))

  return ok(modules, { total: modules.length, cachedAt: new Date().toISOString() })
}

export async function POST(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  clearRegistryCache()

  const modules = await fetchRegistry()
  return ok(modules, { refreshedAt: new Date().toISOString() })
}
