# Purpose
Config NextAuth v5 — implementada em `lib/auth.js` e `lib/auth.config.js`.

# Current State
**Fase 1 completa.** Sem código próprio nesta pasta — config vive em `lib/`.
- `lib/auth.config.js` — Edge-safe (sem argon2), usado por `proxy.js`
- `lib/auth.js` — completo (argon2id), usado por Route Handlers e Server Components
- Bug crítico resolvido: `Role` model importado antes de `populate('roles')` no `authorize`

# Architecture Decisions
- JWT strategy, maxAge 15min
- Payload JWT: `{ id, email, roles }` — sem dados sensíveis
- Split auth config obrigatório para Edge Runtime (proxy.js não pode importar argon2)
