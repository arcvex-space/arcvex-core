import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { updateModuleSchema } from '@/lib/validations'
import { ok, err, unauthorized, forbidden, validationError, isAdmin } from '@/lib/api-helpers'
import { hasPermission } from '@/core/permissions/check'
import { emitEvent } from '@/core/events/bus'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { rateLimited } from '@/lib/api-helpers'
import { bootPermissions } from '@/lib/boot'

export async function POST(request, { params }) {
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

  const parsed = updateModuleSchema.safeParse(body)
  if (!parsed.success) return validationError(parsed.error)

  const { version } = parsed.data
  const { id } = await params

  await connectDB()
  bootPermissions()

  const { default: Module } = await import('@/models/Module')
  const { default: ModuleLog } = await import('@/models/ModuleLog')

  const mod = await Module.findOne({ id })
  if (!mod) return err(404, 'MODULE_NOT_FOUND', 'Módulo não encontrado')

  const fromVersion = mod.version

  const updated = await Module.findOneAndUpdate(
    { id },
    { $set: { version } },
    { new: true }
  )

  await ModuleLog.create({
    moduleId: id,
    action: 'update',
    fromVersion,
    toVersion: version,
    performedBy: session.user.id,
    meta: {},
  })

  emitEvent('core:module:updated', {
    moduleId: id,
    fromVersion,
    toVersion: version,
    by: session.user.id,
  })

  return ok(updated.toJSON())
}
