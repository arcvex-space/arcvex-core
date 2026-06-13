# Purpose
Next.js App Router — páginas, layouts e Route Handlers do Core.

# Responsibilities
- `(auth)/` — rotas públicas sem sidebar
- `(dashboard)/` — rotas protegidas com layout completo
- `api/` — Route Handlers finos (validação + serviço + resposta)

# Current State
**Fase 1 completa:**
- `layout.js` — root layout com SessionProvider
- `globals.css` — Tailwind CSS base
- `(auth)/` — login, register, forgot-password, reset-password
- `(dashboard)/` — layout + home + settings/users + settings/roles
- `api/auth/`, `api/users/`, `api/roles/` — todos implementados

# Architecture Decisions
- Server Components por padrão; `'use client'` apenas para forms e interatividade
- Route Handlers: validar (Zod) → connectDB() → operação → resposta padronizada
- Layouts verificam sessão server-side via `auth()` — nunca via hook cliente
- Nunca importar models Mongoose em componentes cliente

# Dependencies
- `lib/auth.js` · `lib/db.js` · `lib/validations.js` · `models/`

# Next Steps (Fase 2)
- `/marketplace` — catálogo de módulos (Fase 3)
- `/settings/modules` — gestão de módulos instalados
- Sidebar dinâmica via module registry
