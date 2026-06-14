const registry = new Map()

export function registerModule(id, mod) {
  registry.set(id, mod)
}

export function getModule(id) {
  return registry.get(id) ?? null
}

export function getAllModules() {
  return Array.from(registry.entries()).map(([id, mod]) => ({
    id,
    ...mod.metadata,
  }))
}

export function unregisterModule(id) {
  registry.delete(id)
}

export function isRegistered(id) {
  return registry.has(id)
}

export function clearRegistry() {
  registry.clear()
}
