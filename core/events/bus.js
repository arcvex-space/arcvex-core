import { EventEmitter } from 'events'

const bus = new EventEmitter()
bus.setMaxListeners(100)

export function emitEvent(name, data = {}) {
  bus.emit(name, { ...data, _emittedAt: Date.now() })
}

export function onEvent(name, handler) {
  bus.on(name, handler)
  return () => bus.off(name, handler)
}

export function onceEvent(name, handler) {
  bus.once(name, handler)
}

export default bus
