import { emitEvent } from '@/core/events/bus'

export function hasPermission(session, permKey) {
  if (!session) return false
  const roles = session?.user?.roles ?? []
  for (const role of roles) {
    const perms = role.permissions ?? []
    if (perms.includes('*')) return true
    if (perms.includes(permKey)) return true
  }
  const granted = session?.user?.grantedPermissions ?? []
  return granted.includes(permKey)
}

export function requirePermission(session, permKey) {
  if (!hasPermission(session, permKey)) {
    emitEvent('core:permission:denied', {
      userId: session?.user?.id,
      permKey,
    })
    throw Response.json(
      { success: false, error: { code: 'FORBIDDEN', message: 'Sem permissão para esta ação' } },
      { status: 403 }
    )
  }
}
