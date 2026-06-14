# Purpose
EventBus singleton — único canal de comunicação entre Core e módulos.

# Current State
**Fase 2 completa.** `bus.js` implementado e testado.
- `emitEvent(name, data)` · `onEvent(name, handler)` → retorna cleanup fn · `onceEvent(name, handler)`
- Namespace: `core:*` reservado; módulos usam `[moduleId]:[recurso]:[ação]`

# Architecture Decisions
- Node.js `EventEmitter` nativo (sem lib externa)
- `bus.setMaxListeners(100)` para suportar muitos módulos
- `onEvent` retorna `() => bus.off(name, handler)` para cleanup

# Dependencies
Nenhuma.
