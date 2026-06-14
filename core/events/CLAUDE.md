# Purpose
EventBus singleton — único canal de comunicação entre Core e módulos.

# Responsibilities
- `bus.js`: singleton EventEmitter com `emitEvent`, `onEvent`, `onceEvent`
- Garantir que módulos nunca se importem diretamente

# Current State
**Fase 2 completa:** `bus.js` implementado com EventEmitter nativo, maxListeners 100, cleanup via retorno de `onEvent`.

# Architecture Decisions
- Node.js `EventEmitter` nativo (sem lib externa)
- `bus.setMaxListeners(100)` para suportar muitos módulos
- Namespace: `[moduleId]:[recurso]:[ação]` — `core:*` reservado
- `onEvent` retorna função de cleanup `() => bus.off(name, handler)`

# Dependencies
Nenhuma dependência externa.

# Next Steps (Fase 3)
- Persistência de eventos críticos (audit log de eventos)
