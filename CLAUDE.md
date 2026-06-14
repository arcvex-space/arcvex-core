# Purpose
Arcvex Core App — plataforma modular open-source. Núcleo estável sobre o qual módulos independentes são instalados e executados.

# Responsibilities
- Autenticação e sessão (NextAuth v5)
- Gestão de usuários e roles (RBAC)
- Motor de módulos: carregamento, registro, instalação
- EventBus para comunicação entre módulos
- Marketplace integrado (Fase 3+)

# Current State
**Fase 1 e Fase 2 completas.**

Infra: `package.json` · `next.config.js` (security headers) · `proxy.js` (Edge-safe)
Env: `.env.local` necessário: `AUTH_SECRET`, `MONGODB_URI` (Upstash opcional)

Lib layer:
- `lib/db.js` — singleton Mongoose
- `lib/crypto.js` — argon2id
- `lib/validations.js` — Zod: users, roles, auth, modules
- `lib/ratelimit.js` — Upstash lazy init
- `lib/auth.js` + `lib/auth.config.js` — NextAuth v5 JWT 15min
- `lib/seeds.js` — roles admin+user
- `lib/api-helpers.js` — ok, err, unauthorized, forbidden, isAdmin, etc.

Models: `User.js` · `Role.js` · `Module.js` · `ModuleLog.js`

Core (Fase 2):
- `core/events/bus.js` — EventBus (emitEvent, onEvent, onceEvent)
- `core/modules/registry.js` — Map em memória de módulos
- `core/modules/loader.js` — carrega módulos enabled do banco no boot
- `core/permissions/check.js` — hasPermission, requirePermission
- `core/permissions/registry.js` — Map permissionKey → moduleId

API Routes:
- Auth: register · forgot-password · reset-password
- Users: CRUD + roles + /me
- Roles: CRUD
- Modules: GET lista · POST install · DELETE uninstall · PATCH toggle · PATCH config · GET logs

# Architecture Decisions
- Stack: Next.js App Router + MongoDB + NextAuth v5 — JS/JSX sem TypeScript
- JWT 15min, argon2id, soft delete de usuários
- proxy.js usa lib/auth.config.js (sem argon2) — Edge Runtime
- EventBus: Node.js EventEmitter nativo, maxListeners 100
- Módulos nunca importam uns aos outros — apenas via EventBus
- Resposta API: `{ success, data, meta }` / `{ success, error: { code, message } }`

# Dependencies
- `next` · `react` · `next-auth@beta` · `mongoose` · `argon2` · `zod`
- `@upstash/ratelimit` · `@upstash/redis` · `tailwindcss`

# Pendências Adiadas (retomar antes da Fase 4)
- **Email delivery**: forgot-password e convite usam `console.log`. Integrar provedor (Resend, SendGrid ou Nodemailer) e substituir os dois `console.log` em `app/api/auth/forgot-password/route.js` e `app/api/users/invite/route.js`
- **REGISTRY_URL**: definir `REGISTRY_URL=https://raw.githubusercontent.com/arcvex-space/arcvex-registry/main/registry.json` no `.env.local` (e `.env.example`). Sem isso `fetchRegistry()` retorna `[]` e o marketplace fica vazio. Requer o repo `arcvex-registry` público no GitHub.

# Next Steps (Fase 4)
- Criar repositório `arcvex-space/module-crm`
- Seguir estrutura padrão em `docs/SDK.md`
- Adicionar entrada no `arcvex-registry/registry.json` após publicar release
