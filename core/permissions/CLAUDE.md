# Purpose
Motor RBAC — verifica se usuário tem permissão para uma ação.

# Responsibilities
- `check.js`: `hasPermission(session, 'perm:key')` usado em Route Handlers
- `registry.js`: Map em memória `permissionKey → moduleId`

# Current State
**Não implementado — Fase 2.**
Na Fase 1, verificação de admin é feita inline nos Route Handlers via role name.

# Architecture Decisions
- Role `admin` com `permissions: ['*']` sempre retorna true
- `hasPermission` lança `Response 403` automaticamente se sem permissão
- Nunca comparar role pelo nome (`if role === 'admin'`) — usar permissões
- Não revelar qual permissão faltou na resposta 403

# Dependencies
- `models/Role.js` · `lib/auth.js`

# Next Steps
- Fase 2: criar `core/permissions/check.js` e `core/permissions/registry.js`
