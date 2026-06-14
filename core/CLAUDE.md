# Purpose
Engine do Arcvex. Lógica estrutural — sem regras de negócio.

# Responsibilities
- `auth/` — config NextAuth (implementado em `lib/auth.js`)
- `modules/` — loader, registry em memória
- `events/` — EventBus singleton
- `permissions/` — motor RBAC

# Current State
**Fase 2 completa:**
- `events/bus.js` — EventBus (emitEvent, onEvent, onceEvent)
- `modules/registry.js` — Map em memória de módulos
- `modules/loader.js` — carrega módulos habilitados do banco no boot
- `permissions/check.js` — hasPermission, requirePermission
- `permissions/registry.js` — Map de permissões por módulo

# Architecture Decisions
- Core nunca importa módulos pelo nome — apenas via registry
- Sem side-effects no import — inicializações via funções explícitas
- Dynamic import() para carregar módulos — nunca require()

# Dependencies
- `models/Module.js` · `lib/db.js` · `core/events/bus.js`

# Next Steps (Fase 3)
- `modules/installer.js` — download + extração de módulos do marketplace
- `modules/validator.js` — valida module.json
