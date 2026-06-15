import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { installModuleSchema } from '@/lib/validations'
import { ok, created, err, unauthorized, forbidden, validationError, isAdmin, rateLimited } from '@/lib/api-helpers'
import { hasPermission } from '@/core/permissions/check'
import { emitEvent } from '@/core/events/bus'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { bootPermissions } from '@/lib/boot'
import { mountModulePages } from '@/core/modules/pages'
import { installFromRegistry } from '@/core/modules/installer'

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

  const { id, version } = parsed.data

  try {
    const mod = await installFromRegistry(id, version, session.user.id)
    await mountModulePages(id).catch(e => console.error('[arcvex] mount pages:', e.message))
    return created(mod.toJSON())
  } catch (e) {
    const status = { MODULE_NOT_FOUND: 404, MODULE_CONFLICT: 409, MISSING_DEPENDENCY: 422, INCOMPATIBLE_VERSION: 422, DOWNLOAD_FAILED: 502 }
    return err(status[e.code] ?? 500, e.code ?? 'INSTALL_FAILED', e.message ?? 'Falha na instalação')
  }
}
