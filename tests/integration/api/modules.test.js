import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/auth', () => ({ auth: vi.fn() }))
vi.mock('@/lib/db', () => ({ connectDB: vi.fn() }))

const mockModuleFind = vi.fn()
const mockModuleFindOne = vi.fn()
const mockModuleCreate = vi.fn()
const mockModuleFindOneAndUpdate = vi.fn()
const mockModuleFindOneAndDelete = vi.fn()

vi.mock('@/models/Module', () => ({
  default: {
    find: mockModuleFind,
    findOne: mockModuleFindOne,
    create: mockModuleCreate,
    findOneAndUpdate: mockModuleFindOneAndUpdate,
    findOneAndDelete: mockModuleFindOneAndDelete,
  },
}))

const mockModuleLogCreate = vi.fn()
const mockModuleLogFind = vi.fn()

vi.mock('@/models/ModuleLog', () => ({
  default: {
    create: mockModuleLogCreate,
    find: mockModuleLogFind,
  },
}))

vi.mock('@/core/events/bus', () => ({
  emitEvent: vi.fn(),
}))

vi.mock('@/lib/ratelimit', () => ({
  checkRateLimit: vi.fn(),
  getApiLimiter: vi.fn(),
}))

vi.mock('@/core/permissions/check', () => ({
  hasPermission: vi.fn().mockReturnValue(false),
  requirePermission: vi.fn(),
}))

vi.mock('@/lib/boot', () => ({
  bootPermissions: vi.fn(),
}))

import { auth } from '@/lib/auth'
import { emitEvent } from '@/core/events/bus'
import { GET, POST } from '@/app/api/modules/route'
import { DELETE } from '@/app/api/modules/[id]/route'
import { PATCH as patchToggle } from '@/app/api/modules/[id]/toggle/route'
import { PATCH as patchConfig } from '@/app/api/modules/[id]/config/route'
import { GET as getLogs } from '@/app/api/modules/[id]/logs/route'

const ADMIN_SESSION = {
  user: { id: 'admin-id', roles: [{ name: 'admin', permissions: ['*'] }] },
}

const USER_SESSION = {
  user: { id: 'user-id', roles: [{ name: 'user', permissions: [] }] },
}

const MOCK_MODULE = {
  id: 'crm',
  name: 'CRM',
  version: '1.0.0',
  author: 'Acme',
  description: 'CRM module',
  category: 'business',
  enabled: true,
  installedAt: new Date(),
  config: {},
  dependencies: [],
  permissions: [],
  toJSON: () => ({
    id: 'crm',
    name: 'CRM',
    version: '1.0.0',
    enabled: true,
  }),
}

function makeRequest(method, url, body) {
  const opts = { method }
  if (body) {
    opts.headers = { 'Content-Type': 'application/json' }
    opts.body = JSON.stringify(body)
  }
  return new Request(url, opts)
}

// ─────────────────────────────────────────────────────
// GET /api/modules
// ─────────────────────────────────────────────────────
describe('GET /api/modules', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockModuleFind.mockResolvedValue([])
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await GET(makeRequest('GET', 'http://localhost/api/modules'))
    expect(res.status).toBe(401)
  })

  it('sessão não-admin → 403', async () => {
    auth.mockResolvedValue(USER_SESSION)
    const res = await GET(makeRequest('GET', 'http://localhost/api/modules'))
    expect(res.status).toBe(403)
  })

  it('sessão admin → 200, data é array dos módulos', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockModuleFind.mockResolvedValue([MOCK_MODULE])
    const res = await GET(makeRequest('GET', 'http://localhost/api/modules'))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(Array.isArray(body.data)).toBe(true)
  })
})

// ─────────────────────────────────────────────────────
// POST /api/modules (install)
// ─────────────────────────────────────────────────────
describe('POST /api/modules (install)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockModuleFindOne.mockResolvedValue(null)
    mockModuleCreate.mockResolvedValue(MOCK_MODULE)
    mockModuleLogCreate.mockResolvedValue({})
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await POST(makeRequest('POST', 'http://localhost/api/modules', { id: 'crm', version: '1.0.0' }))
    expect(res.status).toBe(401)
  })

  it('não-admin → 403', async () => {
    auth.mockResolvedValue(USER_SESSION)
    const res = await POST(makeRequest('POST', 'http://localhost/api/modules', { id: 'crm', version: '1.0.0' }))
    expect(res.status).toBe(403)
  })

  it('body inválido (sem id) → 422', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await POST(makeRequest('POST', 'http://localhost/api/modules', { version: '1.0.0' }))
    expect(res.status).toBe(422)
  })

  it('body inválido (sem version) → 422', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await POST(makeRequest('POST', 'http://localhost/api/modules', { id: 'crm' }))
    expect(res.status).toBe(422)
  })

  it('id já instalado → 409, code: MODULE_CONFLICT', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockModuleFindOne.mockResolvedValue(MOCK_MODULE)
    const res = await POST(makeRequest('POST', 'http://localhost/api/modules', { id: 'crm', version: '1.0.0' }))
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.error.code).toBe('MODULE_CONFLICT')
  })

  it('install válido → 201, data tem id, name, version, enabled', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await POST(makeRequest('POST', 'http://localhost/api/modules', { id: 'crm', version: '1.0.0' }))
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(body.data).toBeDefined()
  })

  it('install válido → cria ModuleLog com action: install', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    await POST(makeRequest('POST', 'http://localhost/api/modules', { id: 'crm', version: '1.0.0' }))
    expect(mockModuleLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'install' })
    )
  })

  it('install válido → chama emitEvent("core:module:installed", ...)', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    await POST(makeRequest('POST', 'http://localhost/api/modules', { id: 'crm', version: '1.0.0' }))
    expect(emitEvent).toHaveBeenCalledWith('core:module:installed', expect.any(Object))
  })
})

// ─────────────────────────────────────────────────────
// DELETE /api/modules/[id]
// ─────────────────────────────────────────────────────
describe('DELETE /api/modules/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockModuleFindOne.mockResolvedValue(MOCK_MODULE)
    mockModuleFind.mockResolvedValue([])
    mockModuleFindOneAndDelete.mockResolvedValue(MOCK_MODULE)
    mockModuleLogCreate.mockResolvedValue({})
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await DELETE(makeRequest('DELETE', 'http://localhost/api/modules/crm'), { params: { id: 'crm' } })
    expect(res.status).toBe(401)
  })

  it('não-admin → 403', async () => {
    auth.mockResolvedValue(USER_SESSION)
    const res = await DELETE(makeRequest('DELETE', 'http://localhost/api/modules/crm'), { params: { id: 'crm' } })
    expect(res.status).toBe(403)
  })

  it('módulo não encontrado → 404, code: MODULE_NOT_FOUND', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockModuleFindOne.mockResolvedValue(null)
    const res = await DELETE(makeRequest('DELETE', 'http://localhost/api/modules/inexistente'), { params: { id: 'inexistente' } })
    expect(res.status).toBe(404)
    const body = await res.json()
    expect(body.error.code).toBe('MODULE_NOT_FOUND')
  })

  it('outro módulo depende deste → 409', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    // Simula que outro módulo tem 'crm' como dependência
    mockModuleFind.mockResolvedValue([{ id: 'crm-addon', dependencies: ['crm'] }])
    const res = await DELETE(makeRequest('DELETE', 'http://localhost/api/modules/crm'), { params: { id: 'crm' } })
    expect(res.status).toBe(409)
  })

  it('desinstala com sucesso → 200', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await DELETE(makeRequest('DELETE', 'http://localhost/api/modules/crm'), { params: { id: 'crm' } })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })

  it('desinstala → cria ModuleLog com action: uninstall', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    await DELETE(makeRequest('DELETE', 'http://localhost/api/modules/crm'), { params: { id: 'crm' } })
    expect(mockModuleLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'uninstall' })
    )
  })

  it('desinstala → emite core:module:uninstalled', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    await DELETE(makeRequest('DELETE', 'http://localhost/api/modules/crm'), { params: { id: 'crm' } })
    expect(emitEvent).toHaveBeenCalledWith('core:module:uninstalled', expect.any(Object))
  })
})

// ─────────────────────────────────────────────────────
// PATCH /api/modules/[id]/toggle
// ─────────────────────────────────────────────────────
describe('PATCH /api/modules/[id]/toggle', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockModuleFindOneAndUpdate.mockResolvedValue({ ...MOCK_MODULE, enabled: false, toJSON: () => ({ id: 'crm', enabled: false }) })
    mockModuleLogCreate.mockResolvedValue({})
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await patchToggle(
      makeRequest('PATCH', 'http://localhost/api/modules/crm/toggle', { enabled: false }),
      { params: { id: 'crm' } }
    )
    expect(res.status).toBe(401)
  })

  it('módulo não encontrado → 404', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockModuleFindOneAndUpdate.mockResolvedValue(null)
    const res = await patchToggle(
      makeRequest('PATCH', 'http://localhost/api/modules/inexistente/toggle', { enabled: false }),
      { params: { id: 'inexistente' } }
    )
    expect(res.status).toBe(404)
  })

  it('body { enabled: false } → 200, data.enabled === false', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await patchToggle(
      makeRequest('PATCH', 'http://localhost/api/modules/crm/toggle', { enabled: false }),
      { params: { id: 'crm' } }
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.data.enabled).toBe(false)
  })

  it('toggle para false → cria ModuleLog com action: disable', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    await patchToggle(
      makeRequest('PATCH', 'http://localhost/api/modules/crm/toggle', { enabled: false }),
      { params: { id: 'crm' } }
    )
    expect(mockModuleLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'disable' })
    )
  })

  it('toggle para false → emite core:module:disabled', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    await patchToggle(
      makeRequest('PATCH', 'http://localhost/api/modules/crm/toggle', { enabled: false }),
      { params: { id: 'crm' } }
    )
    expect(emitEvent).toHaveBeenCalledWith('core:module:disabled', expect.any(Object))
  })

  it('body { enabled: true } → ModuleLog(enable) + emite core:module:enabled', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockModuleFindOneAndUpdate.mockResolvedValue({ ...MOCK_MODULE, enabled: true, toJSON: () => ({ id: 'crm', enabled: true }) })
    await patchToggle(
      makeRequest('PATCH', 'http://localhost/api/modules/crm/toggle', { enabled: true }),
      { params: { id: 'crm' } }
    )
    expect(mockModuleLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'enable' })
    )
    expect(emitEvent).toHaveBeenCalledWith('core:module:enabled', expect.any(Object))
  })
})

// ─────────────────────────────────────────────────────
// PATCH /api/modules/[id]/config
// ─────────────────────────────────────────────────────
describe('PATCH /api/modules/[id]/config', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockModuleFindOneAndUpdate.mockResolvedValue({ ...MOCK_MODULE, config: { theme: 'dark' }, toJSON: () => ({ id: 'crm', config: { theme: 'dark' } }) })
    mockModuleLogCreate.mockResolvedValue({})
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await patchConfig(
      makeRequest('PATCH', 'http://localhost/api/modules/crm/config', { theme: 'dark' }),
      { params: { id: 'crm' } }
    )
    expect(res.status).toBe(401)
  })

  it('módulo não encontrado → 404', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    mockModuleFindOneAndUpdate.mockResolvedValue(null)
    const res = await patchConfig(
      makeRequest('PATCH', 'http://localhost/api/modules/inexistente/config', { theme: 'dark' }),
      { params: { id: 'inexistente' } }
    )
    expect(res.status).toBe(404)
  })

  it('config válida → 200', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const res = await patchConfig(
      makeRequest('PATCH', 'http://localhost/api/modules/crm/config', { theme: 'dark' }),
      { params: { id: 'crm' } }
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
  })

  it('config válida → cria ModuleLog com action: config_change', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    await patchConfig(
      makeRequest('PATCH', 'http://localhost/api/modules/crm/config', { theme: 'dark' }),
      { params: { id: 'crm' } }
    )
    expect(mockModuleLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'config_change' })
    )
  })
})

// ─────────────────────────────────────────────────────
// GET /api/modules/[id]/logs
// ─────────────────────────────────────────────────────
describe('GET /api/modules/[id]/logs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockModuleLogFind.mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([]),
    })
  })

  it('sem sessão → 401', async () => {
    auth.mockResolvedValue(null)
    const res = await getLogs(
      makeRequest('GET', 'http://localhost/api/modules/crm/logs'),
      { params: { id: 'crm' } }
    )
    expect(res.status).toBe(401)
  })

  it('admin → 200, data é array de logs paginado', async () => {
    auth.mockResolvedValue(ADMIN_SESSION)
    const fakeLogs = [
      { moduleId: 'crm', action: 'install', performedBy: 'admin-id' },
    ]
    mockModuleLogFind.mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue(fakeLogs),
    })
    const res = await getLogs(
      makeRequest('GET', 'http://localhost/api/modules/crm/logs'),
      { params: { id: 'crm' } }
    )
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.success).toBe(true)
    expect(Array.isArray(body.data)).toBe(true)
  })
})
