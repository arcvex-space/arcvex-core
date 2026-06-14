import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { ok, err, unauthorized, forbidden, isAdmin, rateLimited } from '@/lib/api-helpers'
import { hasPermission } from '@/core/permissions/check'
import { emitEvent } from '@/core/events/bus'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { bootPermissions } from '@/lib/boot'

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

  const { id } = await params

  await connectDB()
  bootPermissions()

  const { default: Module } = await import('@/models/Module')
  const { default: ModuleLog } = await import('@/models/ModuleLog')

  const mod = await Module.findOneAndUpdate(
    { id },
    { $set: { config: body } },
    { new: true }
  )
  if (!mod) return err(404, 'MODULE_NOT_FOUND', 'Módulo não encontrado')

  await ModuleLog.create({
    moduleId: id,
    action: 'config_change',
    performedBy: session.user.id,
    meta: { config: body },
  })

  emitEvent('core:module:config_changed', { moduleId: id, by: session.user.id })

  return ok(mod.toJSON())
}
