# Purpose
Config NextAuth v5 e helpers de sessão — implementados em `lib/auth.js` e `lib/auth.config.js`.

# Responsibilities
- Provider Credentials (email + senha argon2id)
- JWT callbacks: injeta `id` e `roles` no token
- `lib/auth.config.js` separado para compatibilidade Edge Runtime

# Current State
**Fase 1 completa.** `lib/auth.js` e `lib/auth.config.js` na raiz cobrem esta responsabilidade.

# Architecture Decisions
- JWT strategy, maxAge 15min
- argon2id — NUNCA bcrypt
- JWT payload: `{ id, email, roles }` — sem dados sensíveis
- middleware.js usa `lib/auth.config.js` (sem argon2) — Edge Runtime seguro

# Dependencies
- `next-auth@beta` · `lib/db.js` · `models/User.js` · `lib/ratelimit.js` · `lib/crypto.js`

# Next Steps (Fase 2+)
- Mover config para `core/auth/config.js` se necessário
