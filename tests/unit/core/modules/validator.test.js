import { describe, it, expect } from 'vitest'
import { validateModuleJson } from '@/core/modules/validator'

// ─────────────────────────────────────────────────────────────────────────────
// Fase 3 — TDD: estes testes falham até que core/modules/validator.js exista
// ─────────────────────────────────────────────────────────────────────────────

const VALID_JSON = {
  id: 'crm',
  name: 'CRM',
  version: '1.2.0',
  author: 'arcvex-dev',
  description: 'Gerenciamento de clientes',
  minCoreVersion: '0.2.0',
  permissions: ['crm:clientes:read', 'crm:clientes:write'],
  menuItems: [{ path: '/crm', label: 'CRM' }],
}

describe('core/modules/validator — validateModuleJson', () => {
  // ─── Campos obrigatórios ──────────────────────────────────────────────────

  it('JSON válido e completo → { valid: true }', () => {
    const result = validateModuleJson(VALID_JSON)
    expect(result).toEqual({ valid: true })
  })

  it('sem campo id → { valid: false, errors contém "id" }', () => {
    const { id: _id, ...noId } = VALID_JSON
    const result = validateModuleJson(noId)
    expect(result.valid).toBe(false)
    expect(result.errors).toBeInstanceOf(Array)
    expect(result.errors.length).toBeGreaterThan(0)
    expect(result.errors.some(e => e.toLowerCase().includes('id'))).toBe(true)
  })

  it('sem campo name → { valid: false, errors contém "name" }', () => {
    const { name: _name, ...noName } = VALID_JSON
    const result = validateModuleJson(noName)
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.toLowerCase().includes('name'))).toBe(true)
  })

  it('sem campo version → { valid: false, errors contém "version" }', () => {
    const { version: _version, ...noVersion } = VALID_JSON
    const result = validateModuleJson(noVersion)
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.toLowerCase().includes('version'))).toBe(true)
  })

  it('sem campo author → { valid: false, errors contém "author" }', () => {
    const { author: _author, ...noAuthor } = VALID_JSON
    const result = validateModuleJson(noAuthor)
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.toLowerCase().includes('author'))).toBe(true)
  })

  // ─── Formato de version (semver X.Y.Z) ───────────────────────────────────

  it('version não é semver ("latest") → inválido', () => {
    const result = validateModuleJson({ ...VALID_JSON, version: 'latest' })
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.toLowerCase().includes('version'))).toBe(true)
  })

  it('version "1.0" (sem patch) → inválido', () => {
    const result = validateModuleJson({ ...VALID_JSON, version: '1.0' })
    expect(result.valid).toBe(false)
  })

  it('version "1.0.0" válida → válido', () => {
    const result = validateModuleJson({ ...VALID_JSON, version: '1.0.0' })
    expect(result.valid).toBe(true)
  })

  // ─── minCoreVersion (opcional, mas deve ser semver se presente) ───────────

  it('minCoreVersion ausente → válido (campo opcional)', () => {
    const { minCoreVersion: _mcv, ...noMcv } = VALID_JSON
    const result = validateModuleJson(noMcv)
    expect(result.valid).toBe(true)
  })

  it('minCoreVersion não é semver ("v2") → inválido', () => {
    const result = validateModuleJson({ ...VALID_JSON, minCoreVersion: 'v2' })
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.toLowerCase().includes('mincoreversion'))).toBe(true)
  })

  it('minCoreVersion "0.2.0" → válido', () => {
    const result = validateModuleJson({ ...VALID_JSON, minCoreVersion: '0.2.0' })
    expect(result.valid).toBe(true)
  })

  // ─── id: apenas a-z0-9 e hífen ────────────────────────────────────────────

  it('id com espaço ("my module") → inválido', () => {
    const result = validateModuleJson({ ...VALID_JSON, id: 'my module' })
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.toLowerCase().includes('id'))).toBe(true)
  })

  it('id com caractere especial ("crm@v2") → inválido', () => {
    const result = validateModuleJson({ ...VALID_JSON, id: 'crm@v2' })
    expect(result.valid).toBe(false)
  })

  it('id com hífen ("module-crm") → válido', () => {
    const result = validateModuleJson({ ...VALID_JSON, id: 'module-crm' })
    expect(result.valid).toBe(true)
  })

  it('id com letra maiúscula ("CRM") → inválido', () => {
    const result = validateModuleJson({ ...VALID_JSON, id: 'CRM' })
    expect(result.valid).toBe(false)
  })

  // ─── permissions: array de strings no formato 'moduleId:recurso:ação' ─────

  it('permissions com item sem formato "x:y:z" → inválido', () => {
    const result = validateModuleJson({ ...VALID_JSON, permissions: ['crm-read'] })
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.toLowerCase().includes('permission'))).toBe(true)
  })

  it('permissions vazio [] → válido', () => {
    const result = validateModuleJson({ ...VALID_JSON, permissions: [] })
    expect(result.valid).toBe(true)
  })

  it('permissions ausente → válido (campo opcional)', () => {
    const { permissions: _perms, ...noPerms } = VALID_JSON
    const result = validateModuleJson(noPerms)
    expect(result.valid).toBe(true)
  })

  it('permissions com item de formato "a:b:c" → válido', () => {
    const result = validateModuleJson({ ...VALID_JSON, permissions: ['crm:clientes:read'] })
    expect(result.valid).toBe(true)
  })

  // ─── menuItems: path deve começar com '/' ────────────────────────────────

  it('menuItems[0].path sem "/" inicial → inválido', () => {
    const result = validateModuleJson({
      ...VALID_JSON,
      menuItems: [{ path: 'crm', label: 'CRM' }],
    })
    expect(result.valid).toBe(false)
    expect(result.errors.some(e => e.toLowerCase().includes('path') || e.toLowerCase().includes('menuitem'))).toBe(true)
  })

  it('menuItems[0].path começando com "/" → válido', () => {
    const result = validateModuleJson({
      ...VALID_JSON,
      menuItems: [{ path: '/crm', label: 'CRM' }],
    })
    expect(result.valid).toBe(true)
  })

  it('menuItems ausente → válido (campo opcional)', () => {
    const { menuItems: _mi, ...noMenuItems } = VALID_JSON
    const result = validateModuleJson(noMenuItems)
    expect(result.valid).toBe(true)
  })

  // ─── JSON nulo / inválido ─────────────────────────────────────────────────

  it('json nulo → { valid: false, errors com mensagem clara }', () => {
    const result = validateModuleJson(null)
    expect(result.valid).toBe(false)
    expect(result.errors).toBeInstanceOf(Array)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('json undefined → { valid: false }', () => {
    const result = validateModuleJson(undefined)
    expect(result.valid).toBe(false)
  })

  it('json string (não objeto) → { valid: false }', () => {
    const result = validateModuleJson('não é objeto')
    expect(result.valid).toBe(false)
  })
})
