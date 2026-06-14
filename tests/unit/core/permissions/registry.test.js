import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  registerPermission,
  getPermissionOwner,
  getAllPermissions,
  clearPermissions,
} from '@/core/permissions/registry'

describe('core/permissions/registry', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearPermissions()
  })

  describe('registerPermission + getPermissionOwner', () => {
    it('registra permissão e recupera o dono corretamente', () => {
      registerPermission('crm:contacts:read', 'crm')
      expect(getPermissionOwner('crm:contacts:read')).toBe('crm')
    })

    it('getPermissionOwner de key inexistente retorna null', () => {
      expect(getPermissionOwner('permissao:inexistente')).toBeNull()
    })

    it('registra múltiplas permissões de módulos diferentes', () => {
      registerPermission('crm:contacts:read', 'crm')
      registerPermission('hr:employees:list', 'hr')
      expect(getPermissionOwner('crm:contacts:read')).toBe('crm')
      expect(getPermissionOwner('hr:employees:list')).toBe('hr')
    })

    it('sobrescreve permissão registrada com nova atribuição', () => {
      registerPermission('crm:contacts:read', 'crm-v1')
      registerPermission('crm:contacts:read', 'crm-v2')
      expect(getPermissionOwner('crm:contacts:read')).toBe('crm-v2')
    })
  })

  describe('getAllPermissions', () => {
    it('retorna array de objetos { permKey, moduleId }', () => {
      registerPermission('crm:contacts:read', 'crm')
      registerPermission('hr:employees:list', 'hr')
      const all = getAllPermissions()
      expect(all).toHaveLength(2)
      expect(all).toEqual(
        expect.arrayContaining([
          { permKey: 'crm:contacts:read', moduleId: 'crm' },
          { permKey: 'hr:employees:list', moduleId: 'hr' },
        ])
      )
    })

    it('retorna array vazio quando não há permissões registradas', () => {
      expect(getAllPermissions()).toEqual([])
    })
  })

  describe('clearPermissions', () => {
    it('clearPermissions limpa todas as permissões registradas', () => {
      registerPermission('crm:contacts:read', 'crm')
      registerPermission('hr:employees:list', 'hr')
      clearPermissions()
      expect(getAllPermissions()).toHaveLength(0)
      expect(getPermissionOwner('crm:contacts:read')).toBeNull()
    })
  })
})
