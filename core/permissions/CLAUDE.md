# Purpose
Motor RBAC — verifica e registra permissões granulares por módulo.

# Responsibilities
- `check.js`: `hasPermission(session, permKey)` e `requirePermission(session, permKey)`
- `registry.js`: Map em memória `permissionKey → moduleId`

# Current State
**Fase 2 completa:** ambos os arquivos implementados e testados.
- `hasPermission`: null session → false; `permissions:['*']` → true; else checa lista
- `requirePermission`: lança `Response 403` e emite `core:permission:denied` se negado
- `registry.js`: `registerPermission`, `getPermissionOwner`, `getAllPermissions`, `clearPermissions`

# Architecture Decisions
- Role com `permissions: ['*']` sempre retorna true (admin total)
- `requirePermission` emite evento antes de lançar
- Payload do evento: `{ userId, permKey }` — não revela detalhes extras

# Dependencies
- `core/events/bus.js`

# Next Steps (Fase 3)
- Integrar `registerPermission` no loader ao inicializar módulos
