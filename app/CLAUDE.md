# Purpose
Next.js App Router — páginas, layouts e Route Handlers do Core.

# Responsibilities
- `(auth)/` — rotas públicas sem sidebar
- `(dashboard)/` — rotas protegidas com layout completo
- `api/` — Route Handlers: validação → serviço → resposta padronizada

# Current State
**Fases 1, 2 e 3 completas.**
Pages: `/login` · `/register` · `/forgot-password` · `/reset-password/[token]` · `/invite/[token]` · `/dashboard` · `/settings/users` · `/settings/roles` · `/settings/modules` · `/marketplace`

# Architecture Decisions
- Server Components por padrão; `'use client'` apenas para forms
- Layouts verificam sessão server-side — nunca hook cliente
- Nunca importar models Mongoose em componentes cliente

# Dependencies
`lib/auth.js` · `lib/db.js` · `lib/validations.js` · `models/` · `core/events/bus.js`

# Next Steps (Fase 4)
- Sidebar dinâmica carrega itens de menu do módulo CRM após instalação
