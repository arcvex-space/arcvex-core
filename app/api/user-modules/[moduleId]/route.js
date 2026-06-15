import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { ok, err, unauthorized, rateLimited } from '@/lib/api-helpers'
import { checkRateLimit, getApiLimiter } from '@/lib/ratelimit'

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

  return ok({ uninstalled: moduleId })
}
