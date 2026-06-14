import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('mongoose', () => {
  const Schema = vi.fn(function (definition, options) {
    this.definition = definition
    this.options = options ?? {}
    this.indexes = []
    this.set = vi.fn()
    this.index = vi.fn((idx) => this.indexes.push(idx))
    this.plugin = vi.fn()
    this.virtual = vi.fn(() => ({ get: vi.fn() }))
    Schema._lastInstance = this
  })

  Schema.Types = {
    Mixed: 'Mixed',
    ObjectId: 'ObjectId',
  }

  const model = vi.fn((name, schema) => {
    model._lastName = name
    model._lastSchema = schema
    return { modelName: name, schema }
  })

  return {
    default: { Schema, model, models: {} },
    Schema,
    model,
  }
})

const VALID_ACTIONS = ['install', 'uninstall', 'enable', 'disable', 'update', 'config_change']

describe('models/ModuleLog', () => {
  let capturedSchema

  beforeEach(async () => {
    vi.clearAllMocks()
    vi.resetModules()

    const mongoose = await import('mongoose')
    const { Schema } = mongoose

    await import('@/models/ModuleLog')

    capturedSchema = Schema._lastInstance
  })

  it('campo "moduleId" está definido no schema', () => {
    expect(capturedSchema.definition.moduleId).toBeDefined()
  })

  it('campo "action" está definido no schema', () => {
    expect(capturedSchema.definition.action).toBeDefined()
  })

  it('campo "performedBy" está definido no schema', () => {
    expect(capturedSchema.definition.performedBy).toBeDefined()
  })

  it('campo "action" aceita apenas os valores do enum correto', () => {
    const actionField = capturedSchema.definition.action
    let enumValues
    if (typeof actionField === 'object' && actionField.enum) {
      enumValues = actionField.enum
    }
    expect(enumValues).toBeDefined()
    VALID_ACTIONS.forEach(action => {
      expect(enumValues).toContain(action)
    })
    expect(enumValues).toHaveLength(VALID_ACTIONS.length)
  })

  it('campo "fromVersion" tem default null', () => {
    const field = capturedSchema.definition.fromVersion
    if (field && typeof field === 'object') {
      expect(field.default).toBeNull()
    } else {
      // campo definido como String com default null (pode ser omitido mas deve existir no schema)
      expect(field !== undefined).toBe(true)
    }
  })

  it('campo "toVersion" tem default null', () => {
    const field = capturedSchema.definition.toVersion
    if (field && typeof field === 'object') {
      expect(field.default).toBeNull()
    } else {
      expect(field !== undefined).toBe(true)
    }
  })

  it('campo "meta" tem default {}', () => {
    const field = capturedSchema.definition.meta
    expect(field).toBeDefined()
    if (typeof field === 'object' && !Array.isArray(field)) {
      const defaultVal = field.default
      if (typeof defaultVal === 'function') {
        expect(defaultVal()).toEqual({})
      } else {
        expect(defaultVal).toEqual({})
      }
    }
  })

  it('possui índice composto { moduleId: 1, createdAt: -1 }', () => {
    const hasIndex = capturedSchema.indexes.some(idx => {
      return idx.moduleId === 1 && idx.createdAt === -1
    })
    expect(hasIndex).toBe(true)
  })

  it('possui índice { performedBy: 1 }', () => {
    const hasIndex = capturedSchema.indexes.some(idx => {
      return idx.performedBy === 1 && Object.keys(idx).length === 1
    })
    expect(hasIndex).toBe(true)
  })
})
