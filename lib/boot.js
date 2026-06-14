import { registerPermission } from '@/core/permissions/registry'

let booted = false

export function bootPermissions() {
  if (booted) return
  booted = true
  registerPermission('modules:manage', 'core')
}
