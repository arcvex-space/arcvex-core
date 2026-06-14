import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { ok, err, unauthorized, forbidden, isAdmin } from '@/lib/api-helpers'
import { emitEvent } from '@/core/events/bus'

export async function PATCH(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const body = await request.json().catch(() => null)
  if (!body) return err(400, 'INVALID_JSON', 'Body inválido')

  const { id } = params

  await connectDB()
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
