# Purpose
Rotas protegidas do Core. Layout com sidebar estática na Fase 1; dinâmica (módulos) na Fase 2.

# Responsibilities
- `layout.jsx` — verifica sessão + renderiza sidebar + logout
- `/dashboard` — home com stats
- `/settings/users` — tabela de usuários (admin)
- `/settings/roles` — grid de roles e permissões (admin)
- `/settings/modules` — gestão de módulos (Fase 2)
- `/marketplace` — catálogo (Fase 3)

# Current State
**Fase 1 completa:**
- `layout.jsx` — Server Component com sidebar estática, logout via Server Action
- `dashboard/page.jsx` — home com StatCards e checklist (rota `/dashboard`)
- `settings/page.jsx` — cards de navegação para sub-settings
- `settings/users/page.jsx` — tabela server-side com roles e status badges
- `settings/roles/page.jsx` — grid com permissões e badge Sistema (amber)

# Architecture Decisions
- `layout.jsx` é Server Component — sem `'use client'`
- Sidebar Fase 1: itens estáticos com badges "Fase 2" e "Fase 3"
- Settings pages verificam `isAdmin(session)` antes de renderizar
- Logout implementado como Server Action (`signOut({ redirectTo: '/login' })`)

# Dependencies
- `lib/auth.js` · `lib/api-helpers.js` · `app/api/users/` · `app/api/roles/`

# Next Steps (Fase 2)
- Sidebar dinâmica via module registry
- `/settings/modules` — instalação e gestão de módulos
- `/marketplace` — catálogo de módulos (Fase 3)
