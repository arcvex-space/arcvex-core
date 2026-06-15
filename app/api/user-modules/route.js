import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { installModuleSchema } from '@/lib/validations'
import { ok, created, err, unauthorized, validationError, rateLimited } from '@/lib/api-helpers'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { mountModulePages } from '@/core/modules/pages'
import { installFromRegistry } from '@/core/modules/installer'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

async function getModulePermissions(moduleId) {
  try {
    const raw = await readFile(join(process.cwd(), 'modules', moduleId, 'module.json'), 'utf-8')
    return JSON.parse(raw).permissions ?? []
  } catch {
    return []
  }
}

export async function GET() {
  const session = await auth()
  if (!session) return unauthorized()

  try {
    await checkRateLimit(getApiLimiter, `api:${session.user.id}`)
  } catch (e) {
    return rateLimited(e.retryAfter)
  }

  await connectDB()
  const [{ default: UserModule }, { default: Module }] = await Promise.all([
    import('@/models/UserModule'),
    import('@/models/Module'),
  ])

  const userModules = await UserModule.find({ userId: session.user.id }).lean()
  const moduleIds   = userModules.map(m => m.moduleId)
  const mods        = await Module.find({ id: { $in: moduleIds } }).lean()
  const modMap      = new Map(mods.map(m => [m.id, m]))

  const data = userModules.map(um => ({
    ...(modMap.get(um.moduleId) ?? { id: um.moduleId, name: um.moduleId }),
    installedAt: um.createdAt,
    config: um.config,
  }))

  return ok(data)
}

export async function POST(request) {
  const session = await auth()
  if (!session) return unauthorized()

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

  await connectDB()
  const [{ default: UserModule }, { default: Module }] = await Promise.all([
    import('@/models/UserModule'),
    import('@/models/Module'),
  ])

  const already = await UserModule.exists({ userId: session.user.id, moduleId: id })
  if (already) return err(409, 'ALREADY_INSTALLED', 'Módulo já instalado na sua conta')

  // Se módulo não está em disco, baixar do registry
  const existsOnDisk = await Module.exists({ id })
  if (!existsOnDisk) {
    try {
      await installFromRegistry(id, version, session.user.id)
      await mountModulePages(id).catch(e => console.error('[arcvex] mount pages:', e.message))
    } catch (e) {
      const status = { MODULE_NOT_FOUND: 404, MISSING_DEPENDENCY: 422, INCOMPATIBLE_VERSION: 422, DOWNLOAD_FAILED: 502 }
      return err(status[e.code] ?? 500, e.code ?? 'INSTALL_FAILED', e.message ?? 'Falha na instalação')
    }
  }

  const [userModule, permissions] = await Promise.all([
    UserModule.create({ userId: session.user.id, moduleId: id }),
    getModulePermissions(id),
  ])

  if (permissions.length > 0) {
    const { default: User } = await import('@/models/User')
    await User.findByIdAndUpdate(session.user.id, {
      $addToSet: { grantedPermissions: { $each: permissions } },
    })
  }

  const mod = await Module.findOne({ id }).lean()
  return created({ ...mod, installedAt: userModule.createdAt, grantedPermissions: permissions })
}
