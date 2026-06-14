# Purpose
Rotas públicas de autenticação. Sem sidebar. Redireciona usuários logados para `/dashboard`.

# Responsibilities
- `/login` · `/register` · `/forgot-password` · `/reset-password/[token]`

# Current State
**Fase 1 completa.** Sem mudanças na Fase 2.

# Architecture Decisions
- Pages verificam sessão server-side → redirect se logado
- Forms são Client Components em `components/auth/`
- forgot-password: resposta sempre 200 (anti-enumeration)
- reset-password: token UUID, expira 1h, uso único

# Dependencies
- `lib/auth.js` · `components/auth/*`

# Next Steps (Fase 3)
- `/invite/[token]` — aceitar convite por email
- Email delivery real (reset token atualmente no console.log)
