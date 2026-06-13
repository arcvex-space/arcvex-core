import { describe, it, expect } from 'vitest'
import {
  emailSchema,
  passwordSchema,
  mongoIdSchema,
  paginationSchema,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  createUserSchema,
  updateUserSchema,
  createRoleSchema,
  updateRoleSchema,
  assignRolesSchema,
} from '@/lib/validations'

describe('validations', () => {
  describe('emailSchema', () => {
    it('aceita email válido', () => {
      const result = emailSchema.safeParse('Test@Example.COM')
      expect(result.success).toBe(true)
      expect(result.data).toBe('test@example.com') // lowercase
    })

    it('rejeita email inválido', () => {
      expect(emailSchema.safeParse('not-an-email').success).toBe(false)
    })

    it('rejeita string vazia', () => {
      expect(emailSchema.safeParse('').success).toBe(false)
    })
  })

  describe('passwordSchema', () => {
    it('aceita senha válida', () => {
      expect(passwordSchema.safeParse('Secure1!pass').success).toBe(true)
    })

    it('rejeita senha curta (menos de 8 chars)', () => {
      const r = passwordSchema.safeParse('Sh0rt!')
      expect(r.success).toBe(false)
      expect(r.error.errors[0].message).toMatch(/8/)
    })

    it('rejeita senha sem maiúscula', () => {
      const r = passwordSchema.safeParse('lowercase1!')
      expect(r.success).toBe(false)
      expect(r.error.errors[0].message).toMatch(/maiúscula/)
    })

    it('rejeita senha sem número', () => {
      const r = passwordSchema.safeParse('NoNumber!')
      expect(r.success).toBe(false)
      expect(r.error.errors[0].message).toMatch(/número/)
    })

    it('rejeita senha sem símbolo especial', () => {
      const r = passwordSchema.safeParse('NoSymbol1')
      expect(r.success).toBe(false)
      expect(r.error.errors[0].message).toMatch(/símbolo/)
    })
  })

  describe('mongoIdSchema', () => {
    it('aceita ObjectId válido (24 hex chars)', () => {
      expect(mongoIdSchema.safeParse('507f1f77bcf86cd799439011').success).toBe(true)
    })

    it('rejeita ID curto', () => {
      expect(mongoIdSchema.safeParse('abc123').success).toBe(false)
    })

    it('rejeita ID com caracteres inválidos', () => {
      expect(mongoIdSchema.safeParse('507f1f77bcf86cd79943901z').success).toBe(false)
    })
  })

  describe('paginationSchema', () => {
    it('usa defaults quando não fornecido', () => {
      const r = paginationSchema.safeParse({})
      expect(r.success).toBe(true)
      expect(r.data.page).toBe(1)
      expect(r.data.limit).toBe(20)
    })

    it('aceita valores customizados', () => {
      const r = paginationSchema.safeParse({ page: '2', limit: '50', search: 'test' })
      expect(r.success).toBe(true)
      expect(r.data.page).toBe(2)
      expect(r.data.limit).toBe(50)
      expect(r.data.search).toBe('test')
    })

    it('rejeita limit acima de 100', () => {
      expect(paginationSchema.safeParse({ limit: '101' }).success).toBe(false)
    })

    it('rejeita page 0 ou negativo', () => {
      expect(paginationSchema.safeParse({ page: '0' }).success).toBe(false)
    })
  })

  describe('registerSchema', () => {
    it('aceita dados válidos', () => {
      const r = registerSchema.safeParse({
        name: 'João Silva',
        email: 'joao@example.com',
        password: 'Secure1!',
      })
      expect(r.success).toBe(true)
    })

    it('rejeita nome muito curto', () => {
      const r = registerSchema.safeParse({
        name: 'J',
        email: 'joao@example.com',
        password: 'Secure1!',
      })
      expect(r.success).toBe(false)
    })

    it('rejeita email inválido', () => {
      const r = registerSchema.safeParse({
        name: 'João',
        email: 'invalid',
        password: 'Secure1!',
      })
      expect(r.success).toBe(false)
    })

    it('rejeita senha fraca', () => {
      const r = registerSchema.safeParse({
        name: 'João',
        email: 'joao@example.com',
        password: 'weak',
      })
      expect(r.success).toBe(false)
    })
  })

  describe('loginSchema', () => {
    it('aceita email e senha', () => {
      const r = loginSchema.safeParse({ email: 'test@test.com', password: 'anypass' })
      expect(r.success).toBe(true)
    })

    it('rejeita senha vazia', () => {
      const r = loginSchema.safeParse({ email: 'test@test.com', password: '' })
      expect(r.success).toBe(false)
    })

    it('rejeita email inválido', () => {
      const r = loginSchema.safeParse({ email: 'bad', password: 'pass' })
      expect(r.success).toBe(false)
    })
  })

  describe('forgotPasswordSchema', () => {
    it('aceita email válido', () => {
      expect(forgotPasswordSchema.safeParse({ email: 'user@example.com' }).success).toBe(true)
    })

    it('rejeita email inválido', () => {
      expect(forgotPasswordSchema.safeParse({ email: 'bad' }).success).toBe(false)
    })
  })

  describe('resetPasswordSchema', () => {
    it('aceita token UUID e senha forte', () => {
      const r = resetPasswordSchema.safeParse({
        token: '550e8400-e29b-41d4-a716-446655440000',
        password: 'NewPass1!',
      })
      expect(r.success).toBe(true)
    })

    it('rejeita token não-UUID', () => {
      const r = resetPasswordSchema.safeParse({
        token: 'not-a-uuid',
        password: 'NewPass1!',
      })
      expect(r.success).toBe(false)
    })

    it('rejeita senha fraca', () => {
      const r = resetPasswordSchema.safeParse({
        token: '550e8400-e29b-41d4-a716-446655440000',
        password: 'weak',
      })
      expect(r.success).toBe(false)
    })
  })

  describe('createUserSchema', () => {
    it('aceita dados válidos', () => {
      const r = createUserSchema.safeParse({
        name: 'Maria',
        email: 'maria@test.com',
        password: 'Secure1!',
      })
      expect(r.success).toBe(true)
    })

    it('rejeita sem email', () => {
      const r = createUserSchema.safeParse({ name: 'Maria', password: 'Secure1!' })
      expect(r.success).toBe(false)
    })
  })

  describe('updateUserSchema', () => {
    it('aceita atualização parcial (só name)', () => {
      const r = updateUserSchema.safeParse({ name: 'Novo Nome' })
      expect(r.success).toBe(true)
    })

    it('aceita avatar URL válida', () => {
      const r = updateUserSchema.safeParse({ avatar: 'https://example.com/pic.jpg' })
      expect(r.success).toBe(true)
    })

    it('aceita avatar null', () => {
      const r = updateUserSchema.safeParse({ avatar: null })
      expect(r.success).toBe(true)
    })

    it('rejeita avatar inválida (não URL)', () => {
      const r = updateUserSchema.safeParse({ avatar: 'not-a-url' })
      expect(r.success).toBe(false)
    })

    it('aceita objeto vazio (todos opcionais)', () => {
      const r = updateUserSchema.safeParse({})
      expect(r.success).toBe(true)
    })
  })

  describe('createRoleSchema', () => {
    it('aceita dados mínimos', () => {
      const r = createRoleSchema.safeParse({ name: 'editor' })
      expect(r.success).toBe(true)
      expect(r.data.permissions).toEqual([])
      expect(r.data.description).toBe('')
    })

    it('converte name para lowercase', () => {
      const r = createRoleSchema.safeParse({ name: 'ADMIN' })
      expect(r.success).toBe(true)
      expect(r.data.name).toBe('admin')
    })

    it('rejeita name muito curto', () => {
      const r = createRoleSchema.safeParse({ name: 'x' })
      expect(r.success).toBe(false)
    })

    it('aceita permissions array', () => {
      const r = createRoleSchema.safeParse({ name: 'editor', permissions: ['read', 'write'] })
      expect(r.success).toBe(true)
      expect(r.data.permissions).toEqual(['read', 'write'])
    })
  })

  describe('updateRoleSchema', () => {
    it('aceita objeto vazio', () => {
      const r = updateRoleSchema.safeParse({})
      expect(r.success).toBe(true)
    })

    it('aceita description', () => {
      const r = updateRoleSchema.safeParse({ description: 'Nova descrição' })
      expect(r.success).toBe(true)
    })

    it('aceita permissions array', () => {
      const r = updateRoleSchema.safeParse({ permissions: ['*'] })
      expect(r.success).toBe(true)
    })
  })

  describe('assignRolesSchema', () => {
    it('aceita array com ObjectIds válidos', () => {
      const r = assignRolesSchema.safeParse({ roles: ['507f1f77bcf86cd799439011'] })
      expect(r.success).toBe(true)
    })

    it('rejeita array vazio', () => {
      const r = assignRolesSchema.safeParse({ roles: [] })
      expect(r.success).toBe(false)
    })

    it('rejeita IDs inválidos', () => {
      const r = assignRolesSchema.safeParse({ roles: ['invalid-id'] })
      expect(r.success).toBe(false)
    })
  })
})
