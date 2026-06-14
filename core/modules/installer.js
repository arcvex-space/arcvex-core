import { connectDB } from '@/lib/db'
import { emitEvent } from '@/core/events/bus'
import { validateModuleJson } from '@/core/modules/validator'

const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutos

let registryCache = null
let registryCachedAt = 0

export function clearRegistryCache() {
  registryCache = null
  registryCachedAt = 0
}

export async function fetchRegistry() {
  const REGISTRY_URL = process.env.REGISTRY_URL
  if (!REGISTRY_URL) return []

  const now = Date.now()
  if (registryCache && now - registryCachedAt < CACHE_TTL_MS) {
    return registryCache
  }

  try {
    const res = await fetch(REGISTRY_URL)
    if (!res.ok) return []
    const data = await res.json()
    registryCache = data.modules ?? []
    registryCachedAt = now
    return registryCache
  } catch {
    return []
  }
}

export async function extractZip(buffer, destPath) {
  const AdmZip = (await import('adm-zip')).default
  const zip = new AdmZip(Buffer.from(buffer))
  zip.extractAllTo(destPath, true)
}

async function defaultReadModuleJson(moduleId) {
  const path = await import('node:path')
  const fs = await import('node:fs/promises')
  const destPath = path.join(process.cwd(), 'modules', moduleId)
  const raw = await fs.readFile(path.join(destPath, 'module.json'), 'utf-8')
  return JSON.parse(raw)
}

function compareVersions(a, b) {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) > (pb[i] ?? 0)) return 1
    if ((pa[i] ?? 0) < (pb[i] ?? 0)) return -1
  }
  return 0
}

export async function installFromRegistry(moduleId, version, performedById, {
  extractFn = extractZip,
  readModuleJson = defaultReadModuleJson,
} = {}) {
  const CORE_VERSION = process.env.CORE_VERSION ?? '0.2.0'

  const registry = await fetchRegistry()
  const entry = registry.find(m => m.id === moduleId && m.version === version)
    ?? registry.find(m => m.id === moduleId)

  if (!entry) {
    throw { code: 'MODULE_NOT_FOUND', message: `Módulo "${moduleId}" não encontrado no registry` }
  }

  if (entry.minCoreVersion && compareVersions(entry.minCoreVersion, CORE_VERSION) > 0) {
    throw { code: 'INCOMPATIBLE_VERSION', message: `Módulo requer Core >= ${entry.minCoreVersion}` }
  }

  await connectDB()
  const { default: Module } = await import('@/models/Module')
  const { default: ModuleLog } = await import('@/models/ModuleLog')

  const existing = await Module.findOne({ id: moduleId })
  if (existing) {
    throw { code: 'MODULE_CONFLICT', message: 'Módulo já instalado' }
  }

  if (entry.dependencies?.length > 0) {
    const installed = await Module.find({ id: { $in: entry.dependencies } })
    const installedIds = installed.map(m => m.id)
    const missing = entry.dependencies.filter(d => !installedIds.includes(d))
    if (missing.length > 0) {
      throw { code: 'MISSING_DEPENDENCY', message: `Dependências ausentes: ${missing.join(', ')}` }
    }
  }

  // Download do zip
  const res = await fetch(entry.download_url)
  if (!res.ok) {
    throw { code: 'DOWNLOAD_FAILED', message: `Falha ao baixar módulo (HTTP ${res.status})` }
  }

  const buffer = await res.arrayBuffer()

  // Extrair (pode ser mockado nos testes)
  const path = await import('node:path')
  const destPath = path.join(process.cwd(), 'modules', moduleId)
  await extractFn(buffer, destPath)

  // Ler e validar module.json extraído
  let moduleJson
  try {
    moduleJson = await readModuleJson(moduleId)
  } catch {
    // Fallback: usa dados do registry entry para validação
    moduleJson = {
      id: entry.id,
      name: entry.name,
      version: entry.version,
      author: entry.author,
      description: entry.description,
      minCoreVersion: entry.minCoreVersion,
      permissions: entry.permissions ?? [],
    }
  }

  const validation = validateModuleJson(moduleJson)
  if (!validation.valid) {
    throw { code: 'INVALID_MODULE_JSON', message: validation.errors.join('; ') }
  }

  const mod = await Module.create({
    id: moduleId,
    name: moduleJson.name ?? entry.name,
    version: moduleJson.version ?? version,
    author: moduleJson.author ?? entry.author,
    description: moduleJson.description ?? entry.description ?? '',
    icon: moduleJson.icon ?? entry.icon ?? null,
    category: moduleJson.category ?? entry.category ?? 'outros',
    dependencies: moduleJson.dependencies ?? entry.dependencies ?? [],
    permissions: moduleJson.permissions ?? [],
  })

  await ModuleLog.create({
    moduleId,
    action: 'install',
    toVersion: mod.version,
    performedBy: performedById,
    meta: { source: 'registry' },
  })

  emitEvent('core:module:installed', { moduleId, version: mod.version, by: performedById })

  return mod
}
