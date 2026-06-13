# Purpose
Arcvex Core App — plataforma modular open-source. Este repositório é o núcleo estável sobre o qual módulos independentes são instalados e executados.

# Responsibilities
- Autenticação e sessão (NextAuth v5)
- Gestão de usuários e roles (RBAC)
- Motor de módulos: carregamento, registro, instalação (Fase 2+)
- Marketplace integrado (Fase 3+)
- EventBus para comunicação entre módulos (Fase 2+)

# Current State
**Fase 1 completa — Core App funcional**

Infraestrutura:
- `package.json` · `next.config.js` (security headers) · `proxy.js` (Edge-safe, Next.js 16)
- `.env.local` necessário: `AUTH_SECRET`, `MONGODB_URI` (Upstash opcional)
- `lib/auth.config.js` separado do `lib/auth.js` para compatibilidade Edge Runtime

Lib layer:
- `lib/db.js` — singleton Mongoose com `global.mongoose` cache
- `lib/crypto.js` — argon2id (memoryCost:65536, timeCost:3, parallelism:4)
- `lib/validations.js` — schemas Zod: users, roles, auth flows
- `lib/ratelimit.js` — Upstash lazy init (null se vars ausentes, dev-safe)
- `lib/auth.js` + `lib/auth.config.js` — NextAuth v5 JWT 15min
- `lib/seeds.js` — roles admin+user criados idempotentemente
- `lib/api-helpers.js` — `ok()`, `err()`, `unauthorized()`, `forbidden()`, etc.

Models:
- `models/User.js` — passwordHash/resetToken protegidos por `select:false` + `toJSON`
- `models/Role.js` — isSystem protege contra delete; permissions:['*'] = admin total

Auth pages + forms (client):
- `/login` · `/register` · `/forgot-password` · `/reset-password/[token]`

Dashboard:
- `app/(dashboard)/layout.jsx` — sidebar estática + logout via Server Action
- `app/(dashboard)/page.jsx` — home com stats

API Routes:
- `POST /api/auth/register` · `POST /api/auth/forgot-password` (anti-enum) · `POST /api/auth/reset-password`
- `GET|POST /api/users` · `GET|PATCH /api/users/me` · `GET|PATCH|DELETE /api/users/[id]`
- `POST /api/users/[id]/roles` · `GET|POST /api/roles` · `GET|PATCH|DELETE /api/roles/[id]`

Settings (admin-only):
- `/settings` · `/settings/users` · `/settings/roles`

# Architecture Decisions
- Stack: Next.js (App Router) + MongoDB + NextAuth v5 — JS/JSX apenas, sem TypeScript
- Auth: JWT strategy, access token 15min, argon2id para senhas
- **`proxy.js` usa `lib/auth.config.js` (sem argon2) — Edge Runtime compatível (Next.js 16: middleware → proxy)**
- Rate limiting: Upstash Redis (login 5/15m, register 3/1h, api 60/1m); null em dev sem Redis
- Validação: Zod em todo Route Handler sem exceção
- Soft delete: `isActive: false` em usuários (nunca hard delete)
- Módulos nunca importam uns aos outros — comunicação via EventBus (Fase 2)
- Resposta API: `{ success, data, meta }` / `{ success, error: { code, message, field } }`
- `serverExternalPackages: ['argon2', '@upstash/redis', '@upstash/ratelimit']` no next.config.js

# Dependencies
- `next` (^15) · `react` · `react-dom`
- `next-auth@beta` (v5) · `mongoose` · `argon2` · `zod`
- `@upstash/ratelimit` · `@upstash/redis`
- `tailwindcss` · `@tailwindcss/postcss`

# Next Steps (Fase 2)
1. `core/events/bus.js` — EventBus singleton (Node.js EventEmitter)
2. `models/Module.js` + `models/ModuleLog.js`
3. `core/modules/loader.js` — carregamento dinâmico de módulos
4. `app/api/modules/*` — CRUD de módulos instalados
5. Sidebar dinâmica via module registry
6. Email delivery para forgot-password (atualmente: console.log)
