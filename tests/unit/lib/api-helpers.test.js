import { describe, it, expect } from 'vitest'
import {
  ok,
  created,
  err,
  unauthorized,
  forbidden,
  notFound,
  validationError,
  rateLimited,
  getIP,
  isAdmin,
} from '@/lib/api-helpers'

describe('api-helpers', () => {
  describe('ok', () => {
    it('retorna status 200 com success:true e data', async () => {
      const res = ok({ id: 1 })
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.success).toBe(true)
      expect(body.data).toEqual({ id: 1 })
    })

    it('inclui meta quando fornecido', async () => {
      const res = ok([], { page: 1, total: 0 })
      const body = await res.json()
      expect(body.meta).toEqual({ page: 1, total: 0 })
    })

    it('não inclui meta quando null', async () => {
      const res = ok({ x: 1 })
      const body = await res.json()
      expect(body.meta).toBeUndefined()
    })
  })

  describe('created', () => {
    it('retorna status 201 com success:true e data', async () => {
      const res = created({ id: 'abc' })
      expect(res.status).toBe(201)
      const body = await res.json()
      expect(body.success).toBe(true)
      expect(body.data).toEqual({ id: 'abc' })
    })
  })

  describe('err', () => {
    it('retorna status e error object corretos', async () => {
      const res = err(400, 'BAD_REQUEST', 'Mensagem de erro')
      expect(res.status).toBe(400)
      const body = await res.json()
      expect(body.success).toBe(false)
      expect(body.error.code).toBe('BAD_REQUEST')
      expect(body.error.message).toBe('Mensagem de erro')
      expect(body.error.field).toBeNull()
    })

    it('inclui field quando fornecido', async () => {
      const res = err(422, 'VALIDATION_ERROR', 'Campo inválido', 'email')
      const body = await res.json()
      expect(body.error.field).toBe('email')
    })
  })

  describe('unauthorized', () => {
    it('retorna 401 com código UNAUTHORIZED', async () => {
      const res = unauthorized()
      expect(res.status).toBe(401)
      const body = await res.json()
      expect(body.error.code).toBe('UNAUTHORIZED')
    })
  })

  describe('forbidden', () => {
    it('retorna 403 com código FORBIDDEN', async () => {
      const res = forbidden()
      expect(res.status).toBe(403)
      const body = await res.json()
      expect(body.error.code).toBe('FORBIDDEN')
    })
  })

  describe('notFound', () => {
    it('retorna 404 com código NOT_FOUND', async () => {
      const res = notFound()
      expect(res.status).toBe(404)
      const body = await res.json()
      expect(body.error.code).toBe('NOT_FOUND')
    })

    it('inclui o nome do recurso na mensagem', async () => {
      const res = notFound('Usuário')
      const body = await res.json()
      expect(body.error.message).toContain('Usuário')
    })
  })

  describe('validationError', () => {
    it('retorna 422 com o primeiro erro do Zod', async () => {
      const zodError = {
        errors: [{ message: 'Campo obrigatório', path: ['email'] }],
      }
      const res = validationError(zodError)
      expect(res.status).toBe(422)
      const body = await res.json()
      expect(body.error.code).toBe('VALIDATION_ERROR')
      expect(body.error.message).toBe('Campo obrigatório')
      expect(body.error.field).toBe('email')
    })

    it('usa null para field quando path está vazio', async () => {
      const zodError = {
        errors: [{ message: 'Erro geral', path: [] }],
      }
      const res = validationError(zodError)
      const body = await res.json()
      expect(body.error.field).toBeNull()
    })
  })

  describe('rateLimited', () => {
    it('retorna 429 com código RATE_LIMITED', async () => {
      const res = rateLimited()
      expect(res.status).toBe(429)
      const body = await res.json()
      expect(body.error.code).toBe('RATE_LIMITED')
    })

    it('inclui Retry-After header', () => {
      const res = rateLimited(120)
      expect(res.headers.get('Retry-After')).toBe('120')
    })
  })

  describe('getIP', () => {
    it('extrai IP do x-forwarded-for', () => {
      const req = { headers: { get: (h) => h === 'x-forwarded-for' ? '192.168.1.1, 10.0.0.1' : null } }
      expect(getIP(req)).toBe('192.168.1.1')
    })

    it('usa x-real-ip como fallback', () => {
      const req = {
        headers: {
          get: (h) => {
            if (h === 'x-forwarded-for') return null
            if (h === 'x-real-ip') return '10.0.0.5'
            return null
          },
        },
      }
      expect(getIP(req)).toBe('10.0.0.5')
    })

    it('retorna "unknown" quando sem headers de IP', () => {
      const req = { headers: { get: () => null } }
      expect(getIP(req)).toBe('unknown')
    })
  })

  describe('isAdmin', () => {
    it('retorna true para role com name admin', () => {
      const session = { user: { roles: [{ name: 'admin', permissions: [] }] } }
      expect(isAdmin(session)).toBe(true)
    })

    it('retorna true para role com permission *', () => {
      const session = { user: { roles: [{ name: 'superuser', permissions: ['*'] }] } }
      expect(isAdmin(session)).toBe(true)
    })

    it('retorna false para usuário sem role admin', () => {
      const session = { user: { roles: [{ name: 'user', permissions: ['read'] }] } }
      expect(isAdmin(session)).toBeFalsy()
    })

    it('retorna false/falsy para session null', () => {
      expect(isAdmin(null)).toBeFalsy()
    })

    it('retorna false/falsy para session sem roles', () => {
      expect(isAdmin({ user: {} })).toBeFalsy()
    })
  })
})
