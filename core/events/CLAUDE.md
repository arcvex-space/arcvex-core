# Purpose
EventBus singleton — único canal de comunicação entre Core e módulos.

# Responsibilities
- `bus.js`: singleton EventEmitter com `emitEvent`, `onEvent`, `onceEvent`
- Garantir que módulos nunca se importem diretamente

# Current State
**Não implementado — Fase 2.**

# Architecture Decisions
- Node.js `EventEmitter` nativo (sem lib externa)
- `bus.setMaxListeners(100)` para suportar muitos módulos
- Namespace: `[moduleId]:[recurso]:[ação]` — `core:*` reservado
- Handlers devem ser idempotentes e nunca lançar exceção sem try/catch
- `onEvent` retorna função de cleanup

# Dependencies
Nenhuma dependência externa.

# Next Steps
- Fase 2: criar `core/events/bus.js`
