import { auth } from '@/lib/auth'
import { ok, unauthorized, forbidden, isAdmin } from '@/lib/api-helpers'
import { fetchRegistry } from '@/core/modules/installer'

export async function GET(request) {
  const session = await auth()
  if (!session) return unauthorized()
  if (!isAdmin(session)) return forbidden()

  const { searchParams } = new URL(request.url)
  const q = (searchParams.get('q') ?? '').toLowerCase().trim()

  const modules = await fetchRegistry()

  if (!q) return ok(modules)

  const filtered = modules.filter(m =>
    m.id?.toLowerCase().includes(q) ||
    m.name?.toLowerCase().includes(q) ||
    m.tags?.some(t => t.toLowerCase().includes(q))
  )

  return ok(filtered)
}
