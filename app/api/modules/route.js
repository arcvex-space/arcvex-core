import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { installModuleSchema } from '@/lib/validations'
import { ok, created, err, unauthorized, forbidden, validationError, isAdmin, rateLimited } from '@/lib/api-helpers'
import { hasPermission } from '@/core/permissions/check'
import { emitEvent } from '@/core/events/bus'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { bootPermissions } from '@/lib/boot'
import { mountModulePages } from '@/core/modules/pages'

export async function GET() {
  const session = await auth()
  if (!session) return unauthorized()
  if (!hasPermission(session, 'modules:manage') && !isAdmin(session)) return forbidden()

  try {
    await checkRateLimit(getApiLimiter, `api:${session.user.id}`)
  } catch (e) {
    return rateLimited(e.retryAfter)
  }

  await connectDB()
  bootPermissions()

  const { default: Module } = await import('@/models/Module')

  const modules = await Module.find()
  return ok(modules)
}

export async function POST(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!hasPermission(session, 'modules:manage') && !isAdmin(session)) return forbidden()

  try {
    await checkRateLimit(getApiLimiter, `api:${session.user.id}`)
  } catch (e) {
    return rateLimited(e.retryAfter)
  }

  const body = await request.json().catch(() => null)
  if (!body) return err(400, 'INVALID_JSON', 'Body inválido')

  const parsed = installModuleSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  const { id, version, name, author, description, icon, category, dependencies, permissions } = parsed.data

  await connectDB()
  bootPermissions()

  const { default: Module } = await import('@/models/Module')
  const { default: ModuleLog } = await import('@/models/ModuleLog')

  const existing = await Module.findOne({ id })
  if (existing) return err(409, 'MODULE_CONFLICT', 'Módulo já instalado', 'id')

  const mod = await Module.create({
    id,
    version,
    name: name ?? id,
    author: author ?? 'unknown',
    description: description ?? '',
    icon: icon ?? null,
    category: category ?? 'outros',
    dependencies: dependencies ?? [],
    permissions: permissions ?? [],
  })

  await ModuleLog.create({
    moduleId: id,
    action: 'install',
    toVersion: version,
    performedBy: session.user.id,
    meta: {},
  })

  emitEvent('core:module:installed', { moduleId: id, version, by: session.user.id })

  await mountModulePages(id).catch(e => console.error('[arcvex] mount pages:', e.message))

  return created(mod.toJSON())
}
