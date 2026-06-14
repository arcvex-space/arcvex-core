import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { ok, err, unauthorized, forbidden, isAdmin, rateLimited } from '@/lib/api-helpers'
import { hasPermission } from '@/core/permissions/check'
import { emitEvent } from '@/core/events/bus'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { bootPermissions } from '@/lib/boot'
import { unmountModulePages } from '@/core/modules/pages'

export async function DELETE(request, { params }) {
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

  const { default: Module } = await import('@/models/Module')
  const { default: ModuleLog } = await import('@/models/ModuleLog')

  const mod = await Module.findOne({ id })
  if (!mod) return err(404, 'MODULE_NOT_FOUND', 'Módulo não encontrado')

  const dependents = await Module.find({ dependencies: id, enabled: true })
  if (dependents.length > 0) {
    return err(409, 'MODULE_CONFLICT', 'Outro módulo depende deste')
  }

  await Module.findOneAndDelete({ id })

  await ModuleLog.create({
    moduleId: id,
    action: 'uninstall',
    fromVersion: mod.version,
    performedBy: session.user.id,
    meta: {},
  })

  emitEvent('core:module:uninstalled', { moduleId: id, by: session.user.id })

  await unmountModulePages(id).catch(e => console.error('[arcvex] unmount pages:', e.message))

  return ok({ id })
}
