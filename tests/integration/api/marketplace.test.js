import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─────────────────────────────────────────────────────────────────────────────
// Fase 3 — TDD: estes testes falham até que app/api/marketplace/* exista
// ─────────────────────────────────────────────────────────────────────────────

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }))
vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))

vi.mock('@/models/Module', () => ({
  default: {
    find: vi.fn(),
  },
}))

vi.mock('@/core/modules/installer', () => ({
  fetchRegistry: vi.fn(),
  clearRegistryCache: vi.fn(),
}))

vi.mock('@/lib/ratelimit', () => ({
  checkRateLimit: vi.fn(),
  getApiLimiter: vi.fn(),
}))

vi.mock('@/core/permissions/check', () => ({
  hasPermission: vi.fn().mockReturnValue(true),
}))

vi.mock('@/lib/boot', () => ({
  bootPermissions: vi.fn(),
}))

import { auth } from '@/lib/auth'
import Module from '@/models/Module'
import { fetchRegistry, clearRegistryCache } from '@/core/modules/installer'
import { GET, POST } from '@/app/api/marketplace/route'
import { GET as searchGET } from '@/app/api/marketplace/search/route'

// ─── Sessions ─────────────────────────────────────────────────────────────────

const ADMIN_SESSION = {
  user: { id: 'admin-id', roles: [{ name: 'admin', permissions: ['*'] }] },
}

const USER_SESSION = {
  user: { id: 'user-id', roles: [{ name: 'user', permissions: [] }] },
}

// ─── Fixtures ─────────────────────────────────────────────────────────────────

const REGISTRY_CRM = {
  id: 'crm',
  name: 'CRM',
  version: '1.2.0',
  author: 'arcvex-dev',
  description: 'Gerenciamento de clientes',
  category: 'vendas',
  tags: ['crm', 'clientes', 'vendas'],
  download_url: 'https://example.com/crm.zip',
  minCoreVersion: '0.1.0',
  icon: null,
}

const REGISTRY_HR = {
  id: 'hr',
  name: 'Recursos Humanos',
  version: '2.0.0',
  author: 'arcvex-dev',
  description: 'Gestão de RH',
  category: 'rh',
  tags: ['hr', 'rh', 'funcionários'],
  download_url: 'https://example.com/hr.zip',
  minCoreVersion: '0.1.0',
  icon: null,
}

function makeRequest(method, url, body) {
  const opts = { method }
  if (body) {
    opts.headers = { 'Content-Type': 'application/json' }
    opts.body = JSON.stringify(body)
  }
  return new Request(url, opts)
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/marketplace
// ─────────────────────────────────────────────────────────────────────────────

describe('GET /api/marketplace', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchRegistry.mockResolvedValue([])
    Module.find.mockResolvedValue([])
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await GET(makeRequest('GET', 'http://localhost/api/marketplace'))
    expect(res.status).toBe(401)
  })

  it('sessão não-admin → 403', async () => {
    auth.mockResolvedValue(USER_SESSION)
    const res = await GET(makeRequest('GET', 'http://localhost/api/marketplace'))
    expect(res.status).toBe(403)
  })

  it('fetchRegistry retorna [] → 200, data: [], meta com cachedAt', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    fetchRegistry.mockResolvedValue([])

    const res = await GET(makeRequest('GET', 'http://localhost/api/marketplace'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.data).toEqual([])
    expect(body.meta).toBeDefined()
    expect(body.meta.cachedAt).toBeDefined()
  })

  it('fetchRegistry retorna 2 módulos, nenhum instalado → installed: false, installedVersion: null', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    fetchRegistry.mockResolvedValue([REGISTRY_CRM, REGISTRY_HR])
    Module.find.mockResolvedValue([])

    const res = await GET(makeRequest('GET', 'http://localhost/api/marketplace'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data).toHaveLength(2)
    body.data.forEach(module => {
      expect(module.installed).toBe(false)
      expect(module.installedVersion).toBeNull()
    })
  })

  it('um módulo instalado no banco → installed: true, installedVersion com a versão correta', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    fetchRegistry.mockResolvedValue([REGISTRY_CRM, REGISTRY_HR])
    Module.find.mockResolvedValue([
      { id: 'crm', version: '1.0.0' },
    ])

    const res = await GET(makeRequest('GET', 'http://localhost/api/marketplace'))

    expect(res.status).toBe(200)
    const body = await res.json()

    const crm = body.data.find(m => m.id === 'crm')
    const hr = body.data.find(m => m.id === 'hr')

    expect(crm.installed).toBe(true)
    expect(crm.installedVersion).toBe('1.0.0')
    expect(hr.installed).toBe(false)
    expect(hr.installedVersion).toBeNull()
  })

  it('?category=vendas → retorna apenas módulos da categoria vendas', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    fetchRegistry.mockResolvedValue([REGISTRY_CRM, REGISTRY_HR])
    Module.find.mockResolvedValue([])

    const res = await GET(makeRequest('GET', 'http://localhost/api/marketplace?category=vendas'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data).toHaveLength(1)
    expect(body.data[0].id).toBe('crm')
  })

  it('?tag=crm → retorna apenas módulos que possuem a tag "crm"', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    fetchRegistry.mockResolvedValue([REGISTRY_CRM, REGISTRY_HR])
    Module.find.mockResolvedValue([])

    const res = await GET(makeRequest('GET', 'http://localhost/api/marketplace?tag=crm'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data).toHaveLength(1)
    expect(body.data[0].id).toBe('crm')
  })

  it('resposta inclui todos os campos do registry entry', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    fetchRegistry.mockResolvedValue([REGISTRY_CRM])
    Module.find.mockResolvedValue([])

    const res = await GET(makeRequest('GET', 'http://localhost/api/marketplace'))

    expect(res.status).toBe(200)
    const body = await res.json()
    const crm = body.data[0]
    expect(crm.id).toBe('crm')
    expect(crm.name).toBe('CRM')
    expect(crm.version).toBe('1.2.0')
    expect(crm.category).toBe('vendas')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/marketplace (refresh)
// ─────────────────────────────────────────────────────────────────────────────

describe('POST /api/marketplace (refresh)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchRegistry.mockResolvedValue([REGISTRY_CRM])
    Module.find.mockResolvedValue([])
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await POST(makeRequest('POST', 'http://localhost/api/marketplace'))
    expect(res.status).toBe(401)
  })

  it('não-admin → 403', async () => {
    auth.mockResolvedValue(USER_SESSION)
    const res = await POST(makeRequest('POST', 'http://localhost/api/marketplace'))
    expect(res.status).toBe(403)
  })

  it('admin → 200, chama clearRegistryCache', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await POST(makeRequest('POST', 'http://localhost/api/marketplace'))

    expect(res.status).toBe(200)
    expect(clearRegistryCache).toHaveBeenCalled()
  })

  it('admin → 200, body com success: true', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await POST(makeRequest('POST', 'http://localhost/api/marketplace'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })

  it('admin → após refresh, retorna lista atualizada do registry', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    fetchRegistry.mockResolvedValue([REGISTRY_CRM, REGISTRY_HR])

    const res = await POST(makeRequest('POST', 'http://localhost/api/marketplace'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body.data)).toBe(true)
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/marketplace/search
// ─────────────────────────────────────────────────────────────────────────────

describe('GET /api/marketplace/search', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    fetchRegistry.mockResolvedValue([REGISTRY_CRM, REGISTRY_HR])
    Module.find.mockResolvedValue([])
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await searchGET(makeRequest('GET', 'http://localhost/api/marketplace/search?q=crm'))
    expect(res.status).toBe(401)
  })

  it('?q=crm → retorna módulos cujo id, name ou tags contêm "crm"', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await searchGET(makeRequest('GET', 'http://localhost/api/marketplace/search?q=crm'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(Array.isArray(body.data)).toBe(true)
    expect(body.data.length).toBeGreaterThan(0)
    // CRM deve aparecer (id "crm" contém "crm")
    expect(body.data.some(m => m.id === 'crm')).toBe(true)
    // HR não deve aparecer
    expect(body.data.some(m => m.id === 'hr')).toBe(false)
  })

  it('?q= (vazio ou ausente) → retorna todos os módulos', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await searchGET(makeRequest('GET', 'http://localhost/api/marketplace/search?q='))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data).toHaveLength(2)
  })

  it('?q=inexistente → retorna []', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await searchGET(makeRequest('GET', 'http://localhost/api/marketplace/search?q=inexistente'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data).toEqual([])
  })

  it('?q=rh → encontra módulo HR pela tag "rh"', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await searchGET(makeRequest('GET', 'http://localhost/api/marketplace/search?q=rh'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data.some(m => m.id === 'hr')).toBe(true)
  })

  it('?q=Recursos → busca é case-insensitive (encontra "Recursos Humanos")', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await searchGET(makeRequest('GET', 'http://localhost/api/marketplace/search?q=recursos'))

    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data.some(m => m.id === 'hr')).toBe(true)
  })

  it('resposta tem success: true e data como array', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await searchGET(makeRequest('GET', 'http://localhost/api/marketplace/search?q=crm'))

    const body = await res.json()
    expect(body.success).toBe(true)
    expect(Array.isArray(body.data)).toBe(true)
  })
})
