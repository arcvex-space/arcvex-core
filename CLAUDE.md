# Purpose
Arcvex Core App — plataforma modular open-source. Núcleo sobre o qual módulos independentes são instalados.

# Responsibilities
- Autenticação e sessão (NextAuth v5)
- Gestão de usuários e roles (RBAC)
- Motor de módulos: carregamento, registro, instalação, marketplace
- EventBus para comunicação entre módulos

# Current State
**Fases 1, 2 e 3 completas.**

Infra: `package.json` · `next.config.js` (security headers) · `proxy.js` (Edge Runtime)
Env obrigatório: `AUTH_SECRET`, `MONGODB_URI` | Opcional: Upstash, `REGISTRY_URL`

Lib: `db.js` · `crypto.js` · `validations.js` · `ratelimit.js` · `auth.js` · `auth.config.js` · `seeds.js` · `api-helpers.js` · `boot.js`
Models: `User.js` · `Role.js` · `Module.js` · `ModuleLog.js`
Core: `events/bus.js` · `modules/registry.js` · `modules/loader.js` · `modules/installer.js` · `modules/validator.js` · `permissions/check.js` · `permissions/registry.js`

API: auth · users · roles · modules (CRUD + toggle + config + logs + update) · marketplace (catalog + search + refresh)
Pages: `/login` · `/register` · `/forgot-password` · `/reset-password/[token]` · `/invite/[token]` · `/dashboard` · `/settings/users` · `/settings/roles` · `/settings/modules` · `/marketplace`

Testes: 27 arquivos · 303 testes (Vitest + Cypress)

# Architecture Decisions
- Next.js App Router + MongoDB + NextAuth v5 — JS/JSX sem TypeScript
- JWT 15min · argon2id · soft delete de usuários
- proxy.js usa `lib/auth.config.js` (sem argon2) — Edge Runtime
- EventBus: Node.js EventEmitter nativo, maxListeners 100
- Módulos nunca importam uns aos outros — apenas via EventBus
- Resposta API: `{ success, data, meta }` / `{ success, error: { code, message } }`

# Dependencies
`next` · `react` · `next-auth@beta` · `mongoose` · `argon2` · `zod` · `adm-zip` · `@upstash/ratelimit` · `@upstash/redis` · `tailwindcss`

# Pendências Adiadas (retomar antes da Fase 4)
- **Email delivery**: `console.log` em `api/auth/forgot-password/route.js` e `api/users/invite/route.js` — integrar Resend/SendGrid/Nodemailer
- **REGISTRY_URL**: definir no `.env.local` e `.env.example` → `https://raw.githubusercontent.com/arcvex-space/arcvex-registry/main/registry.json` (repo deve ser público)

# Next Steps (Fase 4)
- Criar repositório `arcvex-space/module-crm`
- Seguir estrutura padrão em `docs/SDK.md`
- Adicionar entrada no `arcvex-registry/registry.json` após publicar release
