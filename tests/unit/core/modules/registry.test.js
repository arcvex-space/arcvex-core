import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  registerModule,
  getModule,
  getAllModules,
  unregisterModule,
  isRegistered,
  clearRegistry,
} from '@/core/modules/registry'

describe('core/modules/registry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearRegistry()
  })

  describe('registerModule + getModule', () => {
    it('registerModule e getModule funcionam em par', () => {
      const mod = { metadata: { name: 'CRM', version: '1.0.0' }, register: vi.fn() }
      registerModule('crm', mod)
      expect(getModule('crm')).toBe(mod)
    })

    it('getModule de id inexistente retorna null', () => {
      expect(getModule('modulo:inexistente')).toBeNull()
    })
  })

  describe('getAllModules', () => {
    it('getAllModules retorna array com metadata de cada módulo', () => {
      registerModule('crm', { metadata: { name: 'CRM', version: '1.0.0', author: 'Acme' }, register: vi.fn() })
      registerModule('hr', { metadata: { name: 'HR', version: '2.0.0', author: 'Corp' }, register: vi.fn() })
      const all = getAllModules()
      expect(all).toHaveLength(2)
      expect(all).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: 'crm', name: 'CRM', version: '1.0.0' }),
          expect.objectContaining({ id: 'hr', name: 'HR', version: '2.0.0' }),
        ])
      )
    })

    it('getAllModules retorna array vazio quando registry está vazio', () => {
      expect(getAllModules()).toEqual([])
    })
  })

  describe('unregisterModule', () => {
    it('unregisterModule remove o módulo do registry', () => {
      registerModule('crm', { metadata: { name: 'CRM', version: '1.0.0' }, register: vi.fn() })
      expect(isRegistered('crm')).toBe(true)
      unregisterModule('crm')
      expect(getModule('crm')).toBeNull()
      expect(isRegistered('crm')).toBe(false)
    })
  })

  describe('isRegistered', () => {
    it('isRegistered retorna true para módulo registrado', () => {
      registerModule('hr', { metadata: { name: 'HR', version: '1.0.0' }, register: vi.fn() })
      expect(isRegistered('hr')).toBe(true)
    })

    it('isRegistered retorna false para módulo não registrado', () => {
      expect(isRegistered('modulo:nao:existe')).toBe(false)
    })
  })

  describe('clearRegistry', () => {
    it('clearRegistry limpa todos os módulos registrados', () => {
      registerModule('crm', { metadata: { name: 'CRM', version: '1.0.0' }, register: vi.fn() })
      registerModule('hr', { metadata: { name: 'HR', version: '1.0.0' }, register: vi.fn() })
      clearRegistry()
      expect(getAllModules()).toHaveLength(0)
      expect(isRegistered('crm')).toBe(false)
      expect(isRegistered('hr')).toBe(false)
    })
  })

  describe('singleton', () => {
    it('registry é singleton — mesma instância importada em dois módulos', async () => {
      // Importamos novamente o mesmo módulo — deve ser o mesmo Map em memória
      const { registerModule: reg2, getModule: get2 } = await import('@/core/modules/registry')
      registerModule('singleton-test', { metadata: { name: 'Test', version: '0.1.0' }, register: vi.fn() })
      expect(get2('singleton-test')).not.toBeNull()
    })
  })
})
