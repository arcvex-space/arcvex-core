# Purpose
Rotas protegidas do Core. Layout com sidebar estática (Fase 1); dinâmica na Fase 3.

# Responsibilities
- `layout.jsx` — verifica sessão + sidebar + logout
- `/dashboard` — home com stats
- `/settings/users` · `/settings/roles` — gestão (admin)
- `/settings/modules` — gestão de módulos (pendente Fase 3 UI)

# Current State
**Fase 1 completa.** Sidebar estática com badges "Fase 2"/"Fase 3".
API de módulos implementada (Fase 2), mas UI `/settings/modules` ainda pendente.

# Architecture Decisions
- `layout.jsx` é Server Component
- Settings verificam `isAdmin(session)` antes de renderizar
- Logout via Server Action (`signOut`)

# Dependencies
- `lib/auth.js` · `lib/api-helpers.js`

# Next Steps (Fase 3)
- `/settings/modules` — UI de instalação/remoção de módulos
- Sidebar dinâmica via module registry
- `/marketplace` — catálogo
