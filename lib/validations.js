import { z } from 'zod'

export const emailSchema = z.string().email('Email inválido').toLowerCase().trim()

export const passwordSchema = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .regex(/[A-Z]/, 'Deve conter letra maiúscula')
  .regex(/[0-9]/, 'Deve conter número')
  .regex(/[^A-Za-z0-9]/, 'Deve conter símbolo especial')

export const paginationSchema = z.object({
  page:  z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
})

export const mongoIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'ID inválido')

export const registerSchema = z.object({
  name:     z.string().min(2, 'Nome muito curto').max(100).trim(),
  email:    emailSchema,
  password: passwordSchema,
})

export const loginSchema = z.object({
  email:    emailSchema,
  password: z.string().min(1, 'Senha obrigatória'),
})

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export const resetPasswordSchema = z.object({
  token:    z.string().uuid('Token inválido'),
  password: passwordSchema,
})

export const createUserSchema = z.object({
  name:     z.string().min(2).max(100).trim(),
  email:    emailSchema,
  password: passwordSchema,
})

export const updateUserSchema = z.object({
  name:   z.string().min(2).max(100).trim().optional(),
  avatar: z.string().url().nullable().optional(),
})

export const createRoleSchema = z.object({
  name:        z.string().min(2).max(50).toLowerCase().trim(),
  description: z.string().max(200).trim().optional().default(''),
  permissions: z.array(z.string()).default([]),
})

export const updateRoleSchema = z.object({
  description: z.string().max(200).trim().optional(),
  permissions: z.array(z.string()).optional(),
})

export const assignRolesSchema = z.object({
  roles: z.array(mongoIdSchema).min(1, 'Informe ao menos uma role'),
})

export const installModuleSchema = z.object({
  id:          z.string().min(1, 'id obrigatório'),
  version:     z.string().min(1, 'version obrigatória'),
  name:        z.string().min(1).optional(),
  author:      z.string().min(1).optional(),
  description: z.string().optional(),
  icon:        z.string().nullable().optional(),
  category:    z.string().optional(),
  dependencies: z.array(z.string()).optional(),
  permissions:  z.array(z.string()).optional(),
})

export const toggleModuleSchema = z.object({
  enabled: z.boolean(),
})

export const updateModuleSchema = z.object({
  version: z.string().min(1, 'version obrigatória'),
})

export const inviteUserSchema = z.object({
  name:  z.string().min(2, 'Nome obrigatório').trim(),
  email: emailSchema,
})

export const acceptInviteSchema = z.object({
  token:    z.string().min(1, 'Token obrigatório'),
  password: passwordSchema,
})
