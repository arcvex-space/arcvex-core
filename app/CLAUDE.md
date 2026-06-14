# Purpose
Next.js App Router — páginas, layouts e Route Handlers do Core.

# Responsibilities
- `(auth)/` — rotas públicas sem sidebar
- `(dashboard)/` — rotas protegidas com layout completo
- `api/` — Route Handlers finos (validação + serviço + resposta)

# Current State
**Fase 1 completa:** auth pages, dashboard, settings/users, settings/roles, api/auth, api/users, api/roles.
**Fase 2 completa:** api/modules (GET, POST install, DELETE uninstall, PATCH toggle, PATCH config, GET logs).

# Architecture Decisions
- Server Components por padrão; `'use client'` apenas para forms
- Route Handlers: `auth()` → Zod → `connectDB()` → operação → resposta padronizada
- Layouts verificam sessão server-side — nunca hook cliente
- Nunca importar models Mongoose em componentes cliente

# Dependencies
- `lib/auth.js` · `lib/db.js` · `lib/validations.js` · `models/` · `core/events/bus.js`

# Next Steps (Fase 3)
- `/marketplace` — catálogo de módulos
- `/settings/modules` — UI de gestão de módulos
- Sidebar dinâmica via module registry
