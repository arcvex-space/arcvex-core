import { describe, it, expect, vi, beforeEach } from 'vitest'
import { emitEvent, onEvent, onceEvent } from '@/core/events/bus'

describe('core/events/bus', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('emitEvent + onEvent', () => {
    it('emitEvent dispara o handler registrado com onEvent', () => {
      const handler = vi.fn()
      const cleanup = onEvent('test:evento', handler)
      emitEvent('test:evento', { foo: 'bar' })
      expect(handler).toHaveBeenCalledOnce()
      cleanup()
    })

    it('emitEvent injeta _emittedAt no payload', () => {
      const handler = vi.fn()
      const cleanup = onEvent('test:timestamp', handler)
      emitEvent('test:timestamp', { dado: 1 })
      expect(handler).toHaveBeenCalledWith(
        expect.objectContaining({ dado: 1, _emittedAt: expect.any(Number) })
      )
      cleanup()
    })

    it('onEvent retorna função de cleanup; após chamar cleanup, handler não é mais chamado', () => {
      const handler = vi.fn()
      const cleanup = onEvent('test:cleanup', handler)
      emitEvent('test:cleanup')
      expect(handler).toHaveBeenCalledTimes(1)
      cleanup()
      emitEvent('test:cleanup')
      expect(handler).toHaveBeenCalledTimes(1)
    })

    it('múltiplos listeners para o mesmo evento são todos chamados', () => {
      const handler1 = vi.fn()
      const handler2 = vi.fn()
      const cleanup1 = onEvent('test:multi', handler1)
      const cleanup2 = onEvent('test:multi', handler2)
      emitEvent('test:multi', { x: 42 })
      expect(handler1).toHaveBeenCalledOnce()
      expect(handler2).toHaveBeenCalledOnce()
      cleanup1()
      cleanup2()
    })

    it('emitEvent para evento sem listener não lança exceção', () => {
      expect(() => emitEvent('evento:sem:listener', { seguro: true })).not.toThrow()
    })
  })

  describe('onceEvent', () => {
    it('onceEvent dispara o handler apenas uma vez', () => {
      const handler = vi.fn()
      onceEvent('test:once', handler)
      emitEvent('test:once', { first: true })
      emitEvent('test:once', { second: true })
      expect(handler).toHaveBeenCalledTimes(1)
      expect(handler).toHaveBeenCalledWith(expect.objectContaining({ first: true }))
    })
  })

  describe('configuração do bus', () => {
    it('bus tem maxListeners >= 100', async () => {
      // Importamos o módulo de forma isolada para inspecionar o EventEmitter
      // Verificamos indiretamente: registrar 101 listeners não emite aviso (MaxListenersExceededWarning)
      const warnSpy = vi.spyOn(process, 'emit')
      const cleanups = []
      for (let i = 0; i < 101; i++) {
        cleanups.push(onEvent('test:maxlisteners', vi.fn()))
      }
      // Se maxListeners fosse < 100, process emitia warning; verificamos que não houve
      const warningCalls = warnSpy.mock.calls.filter(
        ([event, warning]) => event === 'warning' && warning?.name === 'MaxListenersExceededWarning'
      )
      expect(warningCalls.length).toBe(0)
      cleanups.forEach(c => c())
      warnSpy.mockRestore()
    })
  })
})
