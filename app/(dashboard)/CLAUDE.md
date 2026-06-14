# Purpose
Rotas protegidas do Core. Layout com sidebar dinâmica e logout.

# Responsibilities
- `layout.jsx` — verifica sessão + sidebar + módulos ativos + logout
- `/dashboard` — stats reais (usuários, roles, módulos) + activity feed
- `/settings/users` · `/settings/roles` · `/settings/modules` — gestão admin
- `/marketplace` — catálogo de módulos com busca, filtro e instalação

# Current State
**Fases 1, 2 e 3 completas.**
- Sidebar carrega itens de menu dinamicamente via `Module.find({ enabled: true })`
- `/marketplace`: browse, filtro por categoria, busca local, botão instalar, refresh cache

# Architecture Decisions
- `layout.jsx` é Server Component
- `isAdmin(session)` guarda todas as rotas de settings e marketplace
- Logout via Server Action (`signOut`)

# Dependencies
`lib/auth.js` · `lib/api-helpers.js` · `models/Module.js`
