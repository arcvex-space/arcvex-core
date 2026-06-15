import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { ok, err, unauthorized, rateLimited } from '@/lib/api-helpers'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function DELETE(request, { params }) {
  const session = await auth()
  if (!session) return unauthorized()

  try {
    await checkRateLimit(getApiLimiter, `api:${session.user.id}`)
  } catch (e) {
    return rateLimited(e.retryAfter)
  }

  const { moduleId } = await params

  await connectDB()
  const { default: UserModule } = await import('@/models/UserModule')

  const deleted = await UserModule.findOneAndDelete({ userId: session.user.id, moduleId })
  if (!deleted) return err(404, 'NOT_FOUND', 'Módulo não encontrado na sua conta')

  // Revogar permissões do módulo do usuário
  try {
    const raw = await readFile(join(process.cwd(), 'modules', moduleId, 'module.json'), 'utf-8')
    const permissions = JSON.parse(raw).permissions ?? []
    if (permissions.length > 0) {
      const { default: User } = await import('@/models/User')
      await User.findByIdAndUpdate(session.user.id, {
        $pull: { grantedPermissions: { $in: permissions } },
      })
    }
  } catch { /* módulo pode não estar em disco */ }

  return ok({ uninstalled: moduleId })
}
