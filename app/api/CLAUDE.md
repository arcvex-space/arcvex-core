# Purpose
Route Handlers do Core — camada HTTP fina. Sem lógica de negócio.

# Responsibilities
- `auth/` — NextAuth handlers + register + forgot/reset password
- `users/` — CRUD + roles assignment + perfil próprio
- `roles/` — CRUD com proteção de roles do sistema
- `modules/` — instalar, desinstalar, toggle, config, logs

# Current State
**Fase 1 completa:** api/auth, api/users, api/roles.
**Fase 2 completa:**
- `modules/route.js` — GET lista, POST instala (409 se duplicado)
- `modules/[id]/route.js` — DELETE desinstala (verifica dependentes)
- `modules/[id]/toggle/route.js` — PATCH habilita/desabilita
- `modules/[id]/config/route.js` — PATCH atualiza config
- `modules/[id]/logs/route.js` — GET 50 últimos logs

# Architecture Decisions
- Todo handler: `auth()` → Zod → `connectDB()` → operação → resposta
- `{ success, data, meta }` / `{ success, error: { code, message, field } }`
- Todos endpoints de módulos exigem admin (`isAdmin`)
- `emitEvent` chamado após cada operação de módulo bem-sucedida
- ModuleLog criado em toda operação de módulo

# Dependencies
- `lib/auth.js` · `lib/db.js` · `lib/validations.js` · `lib/api-helpers.js`
- `models/Module.js` · `models/ModuleLog.js` · `core/events/bus.js`

# Next Steps (Fase 3)
- `api/marketplace/*` — catálogo e instalação via registry remoto
- `api/modules/[id]/update` — atualizar versão
