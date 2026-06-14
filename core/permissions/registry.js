const permissions = new Map()

export function registerPermission(permKey, moduleId) {
  permissions.set(permKey, moduleId)
}

export function getPermissionOwner(permKey) {
  return permissions.get(permKey) ?? null
}

export function getAllPermissions() {
  return Array.from(permissions.entries()).map(([permKey, moduleId]) => ({
    permKey,
    moduleId,
  }))
}

export function clearPermissions() {
  permissions.clear()
}
