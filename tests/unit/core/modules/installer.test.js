import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─────────────────────────────────────────────────────────────────────────────
// Fase 3 — TDD: estes testes falham até que core/modules/installer.js exista
// ─────────────────────────────────────────────────────────────────────────────

vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))

vi.mock('@/models/Module', () => ({
  default: {
    findOne: vi.fn(),
    create: vi.fn(),
    find: vi.fn(),
  },
}))

vi.mock('@/models/ModuleLog', () => ({
  default: {
    create: vi.fn(),
  },
}))

vi.mock('@/core/events/bus', () => ({
  emitEvent: vi.fn(),
}))

vi.mock('@/core/modules/validator', () => ({
  validateModuleJson: vi.fn().mockReturnValue({ valid: true }),
}))

// Importações após os mocks
import { connectDB } from '@/lib/db'
import Module from '@/models/Module'
import ModuleLog from '@/models/ModuleLog'
import { emitEvent } from '@/core/events/bus'
import { validateModuleJson } from '@/core/modules/validator'
import { fetchRegistry, installFromRegistry, clearRegistryCache } from '@/core/modules/installer'

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const REGISTRY_ENTRY = {
  id: 'crm',
  name: 'CRM',
  version: '1.2.0',
  author: 'arcvex-dev',
  description: 'Gerenciamento de clientes',
  category: 'vendas',
  tags: ['crm', 'clientes'],
  download_url: 'https://example.com/crm.zip',
  minCoreVersion: '0.1.0',
  icon: null,
}

const REGISTRY_RESPONSE = {
  version: '1',
  modules: [REGISTRY_ENTRY],
}

const VALID_MODULE_JSON = {
  id: 'crm',
  name: 'CRM',
  version: '1.2.0',
  author: 'arcvex-dev',
}

// ─────────────────────────────────────────────────────────────────────────────
// fetchRegistry
// ─────────────────────────────────────────────────────────────────────────────

describe('fetchRegistry', () => {
  let originalRegistryUrl
  let fetchSpy

  beforeEach(() => {
    vi.clearAllMocks()
    clearRegistryCache()
    originalRegistryUrl = process.env.REGISTRY_URL
    fetchSpy = vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    if (originalRegistryUrl !== undefined) {
      process.env.REGISTRY_URL = originalRegistryUrl
    } else {
      delete process.env.REGISTRY_URL
    }
    vi.unstubAllGlobals()
  })

  it('REGISTRY_URL ausente → retorna []', async () => {
    delete process.env.REGISTRY_URL
    const result = await fetchRegistry()
    expect(result).toEqual([])
    expect(fetch).not.toHaveBeenCalled()
  })

  it('fetch retorna JSON válido com modules array → retorna o array', async () => {
    process.env.REGISTRY_URL = 'https://registry.example.com/registry.json'
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => REGISTRY_RESPONSE,
    })
    const result = await fetchRegistry()
    expect(result).toEqual(REGISTRY_RESPONSE.modules)
    expect(fetch).toHaveBeenCalledWith('https://registry.example.com/registry.json')
  })

  it('fetch lança erro de rede → retorna []', async () => {
    process.env.REGISTRY_URL = 'https://registry.example.com/registry.json'
    fetch.mockRejectedValueOnce(new Error('Network Error'))
    const result = await fetchRegistry()
    expect(result).toEqual([])
  })

  it('fetch retorna resposta não-ok (status 500) → retorna []', async () => {
    process.env.REGISTRY_URL = 'https://registry.example.com/registry.json'
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
    })
    const result = await fetchRegistry()
    expect(result).toEqual([])
  })

  it('segunda chamada dentro do TTL → usa cache (fetch não é chamado 2x)', async () => {
    process.env.REGISTRY_URL = 'https://registry.example.com/registry.json'
    fetch.mockResolvedValue({
      ok: true,
      json: async () => REGISTRY_RESPONSE,
    })

    const first = await fetchRegistry()
    const second = await fetchRegistry()

    expect(first).toEqual(REGISTRY_RESPONSE.modules)
    expect(second).toEqual(REGISTRY_RESPONSE.modules)
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('clearRegistryCache() → próxima chamada faz fetch novamente', async () => {
    process.env.REGISTRY_URL = 'https://registry.example.com/registry.json'
    fetch.mockResolvedValue({
      ok: true,
      json: async () => REGISTRY_RESPONSE,
    })

    await fetchRegistry()
    expect(fetch).toHaveBeenCalledTimes(1)

    clearRegistryCache()

    await fetchRegistry()
    expect(fetch).toHaveBeenCalledTimes(2)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// installFromRegistry
// ─────────────────────────────────────────────────────────────────────────────

describe('installFromRegistry', () => {
  let fetchSpy

  beforeEach(() => {
    vi.clearAllMocks()
    clearRegistryCache()

    // Por padrão: REGISTRY_URL definida e fetch retorna registry válido
    process.env.REGISTRY_URL = 'https://registry.example.com/registry.json'
    process.env.CORE_VERSION = '0.2.0'

    fetchSpy = vi.stubGlobal('fetch', vi.fn())

    // fetch para registry
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => REGISTRY_RESPONSE,
    })

    // fetch para download do zip (resposta padrão: ok com buffer)
    fetch.mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(1024),
    })

    // Por padrão: módulo não instalado no banco
    Module.findOne.mockResolvedValue(null)
    Module.find.mockResolvedValue([])
    Module.create.mockResolvedValue({
      id: 'crm',
      name: 'CRM',
      version: '1.2.0',
      author: 'arcvex-dev',
      toJSON: () => ({ id: 'crm', version: '1.2.0' }),
    })
    ModuleLog.create.mockResolvedValue({})
    validateModuleJson.mockReturnValue({ valid: true })
  })

  afterEach(() => {
    delete process.env.REGISTRY_URL
    delete process.env.CORE_VERSION
    vi.unstubAllGlobals()
  })

  it('módulo não encontrado no registry → lança { code: "MODULE_NOT_FOUND" }', async () => {
    // Limpa cache e configura fetch para retornar registry sem o módulo pedido
    clearRegistryCache()
    fetch.mockReset()
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ version: '1', modules: [] }),
    })

    await expect(installFromRegistry('inexistente', '1.0.0')).rejects.toMatchObject({
      code: 'MODULE_NOT_FOUND',
    })
  })

  it('minCoreVersion > CORE_VERSION → lança { code: "INCOMPATIBLE_VERSION" }', async () => {
    // Configura CORE_VERSION menor que minCoreVersion do módulo
    process.env.CORE_VERSION = '0.1.0'

    // Registry entry com minCoreVersion maior
    const incompatibleEntry = { ...REGISTRY_ENTRY, minCoreVersion: '0.5.0' }
    clearRegistryCache()
    fetch.mockReset()
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ version: '1', modules: [incompatibleEntry] }),
    })

    await expect(installFromRegistry('crm', '1.2.0')).rejects.toMatchObject({
      code: 'INCOMPATIBLE_VERSION',
    })
  })

  it('módulo já instalado no banco → lança { code: "MODULE_CONFLICT" }', async () => {
    Module.findOne.mockResolvedValue({ id: 'crm', version: '1.0.0' })

    await expect(installFromRegistry('crm', '1.2.0')).rejects.toMatchObject({
      code: 'MODULE_CONFLICT',
    })
  })

  it('dependência ausente no banco → lança { code: "MISSING_DEPENDENCY" }', async () => {
    // Entry com dependência
    const entryWithDep = { ...REGISTRY_ENTRY, dependencies: ['hr'] }
    clearRegistryCache()
    fetch.mockReset()
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ version: '1', modules: [entryWithDep] }),
    })
    // Download do zip
    fetch.mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(1024),
    })

    // 'hr' não está instalado no banco
    Module.findOne
      .mockResolvedValueOnce(null)  // verificação de duplicata
      .mockResolvedValueOnce(null)  // verificação da dependência 'hr'

    await expect(installFromRegistry('crm', '1.2.0')).rejects.toMatchObject({
      code: 'MISSING_DEPENDENCY',
    })
  })

  it('download falha (fetch retorna status 404) → lança { code: "DOWNLOAD_FAILED" }', async () => {
    clearRegistryCache()
    fetch.mockReset()
    // Primeiro fetch: registry OK
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => REGISTRY_RESPONSE,
    })
    // Segundo fetch: download falha
    fetch.mockResolvedValueOnce({
      ok: false,
      status: 404,
    })

    await expect(installFromRegistry('crm', '1.2.0')).rejects.toMatchObject({
      code: 'DOWNLOAD_FAILED',
    })
  })

  it('validateModuleJson retorna { valid: false } → lança { code: "INVALID_MODULE_JSON" }', async () => {
    validateModuleJson.mockReturnValue({ valid: false, errors: ['id obrigatório'] })

    await expect(installFromRegistry('crm', '1.2.0')).rejects.toMatchObject({
      code: 'INVALID_MODULE_JSON',
    })
  })

  it('sucesso completo → chama Module.create com dados corretos', async () => {
    await installFromRegistry('crm', '1.2.0')

    expect(Module.create).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'crm',
        version: '1.2.0',
      })
    )
  })

  it('sucesso completo → chama ModuleLog.create com action: "install"', async () => {
    await installFromRegistry('crm', '1.2.0')

    expect(ModuleLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'install',
        moduleId: 'crm',
      })
    )
  })

  it('sucesso completo → emite core:module:installed', async () => {
    await installFromRegistry('crm', '1.2.0')

    expect(emitEvent).toHaveBeenCalledWith(
      'core:module:installed',
      expect.objectContaining({ moduleId: 'crm' })
    )
  })

  it('sucesso completo → retorna objeto com dados do módulo instalado', async () => {
    const result = await installFromRegistry('crm', '1.2.0')

    expect(result).toBeDefined()
    expect(result).toMatchObject({ id: 'crm' })
  })

  it('minCoreVersion ausente no entry → instalação prossegue sem erro', async () => {
    const entryNoMcv = { ...REGISTRY_ENTRY }
    delete entryNoMcv.minCoreVersion
    clearRegistryCache()
    fetch.mockReset()
    fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ version: '1', modules: [entryNoMcv] }),
    })
    fetch.mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new ArrayBuffer(1024),
    })

    await expect(installFromRegistry('crm', '1.2.0')).resolves.toBeDefined()
  })
})
