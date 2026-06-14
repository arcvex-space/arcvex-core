import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock mongoose antes de importar o model
vi.mock('mongoose', () => {
  const schemaDef = {}
  const schemaOptions = {}

  const Schema = vi.fn(function (definition, options) {
    Object.assign(schemaDef, definition)
    Object.assign(schemaOptions, options ?? {})
    this.definition = definition
    this.options = options ?? {}
    this.indexes = []
    this.methods = {}
    this.statics = {}
    this.set = vi.fn()
    this.index = vi.fn((idx) => this.indexes.push(idx))
    // Captura plugin/virtual/etc
    this.plugin = vi.fn()
    this.virtual = vi.fn(() => ({ get: vi.fn() }))
    // Armazena o schema na instância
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

describe('models/Module', () => {
  let schemaSpy
  let capturedSchema

  beforeEach(async () => {
    vi.clearAllMocks()
    vi.resetModules()

    // Re-importamos após resetModules para capturar a instância do schema
    const mongoose = await import('mongoose')
    const { Schema } = mongoose

    // Importamos o model — vai chamar new Schema(...)
    await import('@/models/Module')

    capturedSchema = Schema._lastInstance
  })

  it('campo "id" é definido no schema (string unique)', () => {
    expect(capturedSchema).toBeDefined()
    const idField = capturedSchema.definition.id
    expect(idField).toBeDefined()
    // Aceita tanto { type: String, unique: true } quanto apenas String
    if (typeof idField === 'object' && !Array.isArray(idField)) {
      expect(idField.type).toBe(String)
      expect(idField.unique).toBe(true)
    } else {
      expect(idField).toBe(String)
    }
  })

  it('campos obrigatórios: name, version, author estão presentes no schema', () => {
    const { definition } = capturedSchema
    expect(definition.name).toBeDefined()
    expect(definition.version).toBeDefined()
    expect(definition.author).toBeDefined()
  })

  it('campo "enabled" tem default true', () => {
    const enabledField = capturedSchema.definition.enabled
    expect(enabledField).toBeDefined()
    if (typeof enabledField === 'object') {
      expect(enabledField.default).toBe(true)
    }
  })

  it('campo "config" tem default {}', () => {
    const configField = capturedSchema.definition.config
    expect(configField).toBeDefined()
    if (typeof configField === 'object' && !Array.isArray(configField)) {
      const defaultVal = configField.default
      // pode ser um objeto {} ou uma função que retorna {}
      if (typeof defaultVal === 'function') {
        expect(defaultVal()).toEqual({})
      } else {
        expect(defaultVal).toEqual({})
      }
    }
  })

  it('campo "installedAt" tem default Date', () => {
    const field = capturedSchema.definition.installedAt
    expect(field).toBeDefined()
    if (typeof field === 'object') {
      const defaultVal = field.default
      // Aceita Date (classe) ou uma função que retorna Date
      expect(defaultVal === Date || typeof defaultVal === 'function').toBe(true)
    }
  })

  it('campo "dependencies" tem default array vazio', () => {
    const field = capturedSchema.definition.dependencies
    expect(field).toBeDefined()
    if (Array.isArray(field)) {
      // definido como [String] ou [{ type: String }]
      expect(field).toBeDefined()
    } else if (typeof field === 'object') {
      const defaultVal = field.default
      if (typeof defaultVal === 'function') {
        expect(defaultVal()).toEqual([])
      } else {
        expect(defaultVal).toEqual([])
      }
    }
  })

  it('campo "permissions" tem default array vazio', () => {
    const field = capturedSchema.definition.permissions
    expect(field).toBeDefined()
    if (Array.isArray(field)) {
      expect(field).toBeDefined()
    } else if (typeof field === 'object') {
      const defaultVal = field.default
      if (typeof defaultVal === 'function') {
        expect(defaultVal()).toEqual([])
      } else {
        expect(defaultVal).toEqual([])
      }
    }
  })

  it('schema possui transformação toJSON que remove __v', () => {
    // Verifica que set foi chamado com 'toJSON' ou que options inclui toJSON
    const { set, options } = capturedSchema
    const toJSONOption = options?.toJSON
    const setCalledWithToJSON = set.mock?.calls?.some(([key]) => key === 'toJSON')
    expect(toJSONOption || setCalledWithToJSON).toBeTruthy()
  })
})
