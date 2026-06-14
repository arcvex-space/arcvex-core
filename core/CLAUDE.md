# Purpose
Engine do Arcvex. Lógica estrutural — sem regras de negócio.

# Responsibilities
- `events/` — EventBus singleton
- `modules/` — loader, registry, installer, validator
- `permissions/` — motor RBAC

# Current State
**Fases 2 e 3 completas.**
- `events/bus.js` · `modules/registry.js` · `modules/loader.js` · `permissions/check.js` · `permissions/registry.js` — Fase 2
- `modules/installer.js` · `modules/validator.js` — Fase 3

# Architecture Decisions
- Core nunca importa módulos pelo nome — apenas via registry
- Sem side-effects no import — inicializações via funções explícitas
- Dynamic `import()` para carregar módulos — nunca `require()`

# Dependencies
`models/Module.js` · `lib/db.js` · `core/events/bus.js`
