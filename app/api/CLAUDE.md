# Purpose
Route Handlers do Core — camada HTTP fina. Sem lógica de negócio.

# Responsibilities
- `auth/[...nextauth]/` — NextAuth handlers
- `auth/register/` · `auth/forgot-password/` · `auth/reset-password/`
- `users/` — CRUD + roles assignment + perfil próprio
- `roles/` — CRUD com proteção de roles do sistema

# Current State
**Fase 1 completa:**
- `auth/[...nextauth]/route.js` — export GET/POST do NextAuth
- `auth/register/route.js` — rate limit + Zod + hash + create + assign role 'user'
- `auth/forgot-password/route.js` — sempre retorna 200 (anti-enumeration), gera UUID token
- `auth/reset-password/route.js` — valida token + expiry, hash nova senha, limpa token
- `users/route.js` — GET paginado (search por name/email) + POST (admin)
- `users/me/route.js` — GET + PATCH próprio perfil
- `users/[id]/route.js` — GET + PATCH + DELETE soft (admin, bloqueia self-delete)
- `users/[id]/roles/route.js` — POST substitui todas as roles
- `roles/route.js` — GET + POST (admin)
- `roles/[id]/route.js` — GET + PATCH + DELETE (bloqueia isSystem com 403)

# Architecture Decisions
- Todo handler: `auth()` → Zod parse → `connectDB()` → operação → resposta
- Resposta sucesso: `{ success: true, data, meta }`
- Resposta erro: `{ success: false, error: { code, message, field } }`
- `passwordHash` NUNCA retornado (User.toJSON remove automaticamente)
- Rate limit nos endpoints de auth; null em dev sem Upstash configurado

# Dependencies
- `lib/auth.js` · `lib/db.js` · `lib/validations.js` · `lib/ratelimit.js` · `lib/api-helpers.js` · `models/`

# Next Steps (Fase 2)
- `api/modules/*` — CRUD de módulos instalados
- `api/marketplace/*` — catálogo (Fase 3)
- `api/users/invite/route.js` — convite por email (Fase 6)
