# Purpose
Engine do Arcvex. Contém apenas lógica estrutural — sem regras de negócio.

# Responsibilities
- `auth/` — config NextAuth e helpers de sessão
- `modules/` — loader, registry em memória, installer (Fase 2)
- `events/` — EventBus singleton (Fase 2)
- `permissions/` — motor RBAC, `hasPermission()` (Fase 2)

# Current State
Fase 1: diretórios criados com CLAUDE.md. Nenhum código implementado ainda.
Fase 2 implementará todos os subdiretórios.

# Architecture Decisions
- Core nunca importa módulos pelo nome — apenas via registry
- Exports limpos por `index.js` em cada subdiretório
- Sem side-effects no import — inicializações via funções explícitas

# Dependencies
Interno: nenhum ainda.
Externo: `next-auth@beta` (core/auth), `@upstash/redis` (Fase 2)

# Next Steps
- Fase 2: implementar `core/events/bus.js`, `core/modules/loader.js`, `core/permissions/check.js`
