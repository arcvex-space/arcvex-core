import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/core/events/bus', () => ({
  emitEvent: vi.fn(),
}))

import { hasPermission, requirePermission } from '@/core/permissions/check'
import { emitEvent } from '@/core/events/bus'

const sessaoAdmin = {
  user: {
    id: 'admin-id',
    roles: [{ name: 'admin', permissions: ['*'] }],
  },
}

const sessaoComPermissao = {
  user: {
    id: 'user-id',
    roles: [{ name: 'editor', permissions: ['crm:contacts:read', 'crm:contacts:write'] }],
  },
}

const sessaoSemPermissao = {
  user: {
    id: 'user-id',
    roles: [{ name: 'viewer', permissions: ['dashboard:read'] }],
  },
}

const sessaoMultiRoles = {
  user: {
    id: 'user-id',
    roles: [
      { name: 'viewer', permissions: ['dashboard:read'] },
      { name: 'crm-user', permissions: ['crm:contacts:read'] },
    ],
  },
}

describe('core/permissions/check', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('hasPermission', () => {
    it('admin com permissions ["*"] → sempre retorna true para qualquer permissão', () => {
      expect(hasPermission(sessaoAdmin, 'crm:contacts:read')).toBe(true)
      expect(hasPermission(sessaoAdmin, 'qualquer:permissao:aqui')).toBe(true)
    })

    it('role com a permissão específica → retorna true', () => {
      expect(hasPermission(sessaoComPermissao, 'crm:contacts:read')).toBe(true)
    })

    it('role sem a permissão específica → retorna false', () => {
      expect(hasPermission(sessaoSemPermissao, 'crm:contacts:read')).toBe(false)
    })

    it('session null → retorna false', () => {
      expect(hasPermission(null, 'crm:contacts:read')).toBe(false)
    })

    it('session undefined → retorna false', () => {
      expect(hasPermission(undefined, 'qualquer')).toBe(false)
    })

    it('múltiplas roles, uma tem a permissão → retorna true', () => {
      expect(hasPermission(sessaoMultiRoles, 'crm:contacts:read')).toBe(true)
    })

    it('múltiplas roles, nenhuma tem a permissão → retorna false', () => {
      expect(hasPermission(sessaoMultiRoles, 'hr:employees:delete')).toBe(false)
    })
  })

  describe('requirePermission', () => {
    it('não lança quando o usuário tem a permissão', () => {
      expect(() => requirePermission(sessaoComPermissao, 'crm:contacts:read')).not.toThrow()
    })

    it('lança Response 403 quando sem permissão', () => {
      expect(() => requirePermission(sessaoSemPermissao, 'crm:contacts:read')).toThrow()
      try {
        requirePermission(sessaoSemPermissao, 'crm:contacts:read')
      } catch (thrown) {
        expect(thrown).toBeInstanceOf(Response)
        expect(thrown.status).toBe(403)
      }
    })

    it('emite evento core:permission:denied quando nega acesso', () => {
      try {
        requirePermission(sessaoSemPermissao, 'crm:contacts:read')
      } catch (_) {
        // esperado
      }
      expect(emitEvent).toHaveBeenCalledWith(
        'core:permission:denied',
        expect.objectContaining({ permKey: 'crm:contacts:read' })
      )
    })

    it('não emite evento quando permissão é concedida', () => {
      requirePermission(sessaoComPermissao, 'crm:contacts:read')
      expect(emitEvent).not.toHaveBeenCalled()
    })
  })
})
