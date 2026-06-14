# Purpose
Rotas públicas de autenticação. Sem sidebar. Redireciona usuários logados para `/dashboard`.

# Responsibilities
- `/login` · `/register` · `/forgot-password` · `/reset-password/[token]` · `/invite/[token]`

# Current State
**Fases 1 e 3 completas.**
- Forms em `components/auth/`: `LoginForm` · `RegisterForm` · `ForgotPasswordForm` · `ResetPasswordForm` · `AcceptInviteForm`
- forgot-password e invite: `console.log` (email delivery pendente — ver CLAUDE.md raiz)
- Login mostra banner de sucesso para `?reset=1` e `?invited=1`

# Architecture Decisions
- Pages verificam sessão server-side → redirect se logado
- forgot-password: resposta sempre 200 (anti-enumeration)
- reset-password: token UUID, expira 1h, uso único
- invite: token UUID, expira 48h, ativa `isActive` ao aceitar

# Dependencies
`lib/auth.js` · `components/auth/*`
