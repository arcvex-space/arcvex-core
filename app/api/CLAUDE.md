# Purpose
Route Handlers do Core — camada HTTP fina. Sem lógica de negócio.

# Responsibilities
- `auth/` — NextAuth + register + forgot/reset password + invite/accept
- `users/` — CRUD + roles + /me + /invite + /[id]/activate
- `roles/` — CRUD (isSystem protegido)
- `modules/` — lista · install · uninstall · toggle · config · logs · update
- `marketplace/` — catálogo + search + refresh

# Current State
**Fases 1, 2 e 3 completas.**
Todos os endpoints seguem: `auth()` → Zod → `connectDB()` → operação → resposta
Rate limit em endpoints de módulos e marketplace (`getApiLimiter` por userId)

# Architecture Decisions
- `{ success, data, meta }` / `{ success, error: { code, message, field } }`
- `isAdmin()` exigido em todos os endpoints de gestão
- `emitEvent` após cada operação de módulo bem-sucedida
- `ModuleLog` criado em toda operação de módulo
- `await params` obrigatório em rotas dinâmicas (Next.js 16)

# Dependencies
`lib/auth.js` · `lib/db.js` · `lib/validations.js` · `lib/api-helpers.js` · `models/` · `core/events/bus.js` · `core/modules/installer.js`
