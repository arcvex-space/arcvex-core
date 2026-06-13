# Purpose
Configuração NextAuth v5 e helpers de sessão. Implementado em `lib/auth.js` na Fase 1.

# Responsibilities
- Config do provider Credentials (email + senha)
- JWT callbacks: injeta `id` e `roles` no token
- Helper `getCurrentUser(session)`

# Current State
Não implementado. `lib/auth.js` na raiz cobre esta responsabilidade na Fase 1.

# Architecture Decisions
- Estratégia JWT, maxAge 15min
- Senha: argon2id — NUNCA bcrypt
- JWT payload: apenas `{ id, email, roles }` — sem dados sensíveis
- Rate limit de login aplicado dentro do `authorize()`, antes de verificar senha

# Dependencies
- `next-auth@beta` · `lib/db.js` · `models/User.js` · `lib/ratelimit.js` · `lib/crypto.js`

# Next Steps
- Fase 1: `lib/auth.js` já cobre esta responsabilidade
- Fase 2: mover config para `core/auth/config.js` se crescer
