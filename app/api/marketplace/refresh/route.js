import { auth } from '@/lib/auth'
import { ok, unauthorized, forbidden, isAdmin } from '@/lib/api-helpers'
import { clearRegistryCache, fetchRegistry } from '@/core/modules/installer'

export async function POST(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  clearRegistryCache()
  const modules = await fetchRegistry()

  return ok(modules, { refreshedAt: new Date().toISOString() })
}
