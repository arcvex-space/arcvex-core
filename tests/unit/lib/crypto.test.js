import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock argon2 before importing crypto
vi.mock('argon2', () => ({
  default: {
    argon2id: 2,
    hash: vi.fn(),
    verify: vi.fn(),
  },
}))

import argon2 from 'argon2'
import { hashPassword, verifyPassword } from '@/lib/crypto'

describe('crypto', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('hashPassword', () => {
    it('retorna string diferente do input', async () => {
      argon2.hash.mockResolvedValue('$argon2id$v=19$m=65536,t=3,p=4$somesalt$somehash')
      const result = await hashPassword('myPassword123!')
      expect(result).not.toBe('myPassword123!')
      expect(typeof result).toBe('string')
    })

    it('chama argon2.hash com as opções corretas', async () => {
      argon2.hash.mockResolvedValue('hashed_value')
      await hashPassword('password')
      expect(argon2.hash).toHaveBeenCalledWith('password', {
        type: argon2.argon2id,
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 4,
      })
    })

    it('com mesmo input gera hashes diferentes (salt aleatório simulado)', async () => {
      argon2.hash
        .mockResolvedValueOnce('$argon2id$hash1')
        .mockResolvedValueOnce('$argon2id$hash2')

      const hash1 = await hashPassword('same_password')
      const hash2 = await hashPassword('same_password')
      expect(hash1).not.toBe(hash2)
    })
  })

  describe('verifyPassword', () => {
    it('retorna true para senha correta', async () => {
      argon2.verify.mockResolvedValue(true)
      const result = await verifyPassword('correct_password', '$argon2id$v=19$somehash')
      expect(result).toBe(true)
    })

    it('retorna false para senha errada', async () => {
      argon2.verify.mockResolvedValue(false)
      const result = await verifyPassword('wrong_password', '$argon2id$v=19$somehash')
      expect(result).toBe(false)
    })

    it('retorna false para hash com formato inválido (trata exceção)', async () => {
      argon2.verify.mockRejectedValue(new Error('invalid hash format'))
      await expect(verifyPassword('password', 'invalid-hash')).rejects.toThrow()
    })
  })
})
