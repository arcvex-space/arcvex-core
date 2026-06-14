import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { toggleModuleSchema } from '@/lib/validations'
import { ok, err, unauthorized, forbidden, validationError, isAdmin, rateLimited } from '@/lib/api-helpers'
import { hasPermission } from '@/core/permissions/check'
import { emitEvent } from '@/core/events/bus'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { bootPermissions } from '@/lib/boot'
import { mountModulePages, unmountModulePages } from '@/core/modules/pages'

export async function PATCH(request, { params }) {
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

  const parsed = toggleModuleSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  const { id } = await params
  const { enabled } = parsed.data

  await connectDB()
  bootPermissions()

  const { default: Module } = await import('@/models/Module')
  const { default: ModuleLog } = await import('@/models/ModuleLog')

  const mod = await Module.findOneAndUpdate(
    { id },
    { $set: { enabled } },
    { new: true }
  )
  if (!mod) return err(404, 'MODULE_NOT_FOUND', 'Módulo não encontrado')

  const action = enabled ? 'enable' : 'disable'
  const event = enabled ? 'core:module:enabled' : 'core:module:disabled'

  await ModuleLog.create({
    moduleId: id,
    action,
    performedBy: session.user.id,
    meta: {},
  })

  emitEvent(event, { moduleId: id, enabled, by: session.user.id })

  if (enabled) {
    await mountModulePages(id).catch(e => console.error('[arcvex] mount pages:', e.message))
  } else {
    await unmountModulePages(id).catch(e => console.error('[arcvex] unmount pages:', e.message))
  }

  return ok(mod.toJSON())
}
