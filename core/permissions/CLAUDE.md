# Purpose
Motor RBAC — verifica e registra permissões granulares por módulo.

# Current State
**Fase 2 completa.** Ambos implementados e testados.
- `check.js`: `hasPermission(session, permKey)` (null→false, `['*']`→true, else checa roles) · `requirePermission` lança `Response 403` e emite `core:permission:denied`
- `registry.js`: `registerPermission(permKey, moduleId)` · `getPermissionOwner(permKey)` · `getAllPermissions()` · `clearPermissions()`
- `lib/boot.js` registra `modules:manage` para o core no boot

# Architecture Decisions
- Role com `permissions: ['*']` sempre retorna true (admin total)
- `requirePermission` emite evento antes de lançar — permite audit log

# Dependencies
`core/events/bus.js`
