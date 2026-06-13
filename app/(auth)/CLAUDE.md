# Purpose
Rotas públicas de autenticação. Sem sidebar. Redireciona usuários logados para `/dashboard`.

# Responsibilities
- `/login` · `/register` · `/forgot-password` · `/reset-password/[token]`
- `/invite/[token]` (Fase 3)

# Current State
**Fase 1 completa:**
- `layout.jsx` — centered layout, redireciona logados para /dashboard
- `login/page.jsx` + `components/auth/LoginForm.jsx` — trata RATE_LIMITED
- `register/page.jsx` + `components/auth/RegisterForm.jsx` — POST /api/auth/register → auto-login
- `forgot-password/page.jsx` + `components/auth/ForgotPasswordForm.jsx` — sempre exibe sucesso
- `reset-password/[token]/page.jsx` + `components/auth/ResetPasswordForm.jsx`

# Architecture Decisions
- Cada page.jsx verifica sessão server-side → `redirect('/dashboard')` se logado
- Forms são Client Components (`'use client'`) em `components/auth/`
- forgot-password: resposta sempre 200 mesmo se email não existe (anti-enumeration)
- reset-password: token UUID, expira 1h, uso único; campos com `select: false` no model

# Dependencies
- `lib/auth.js` · `lib/validations.js` · `components/auth/*`

# Next Steps (Fase 3)
- `/invite/[token]` — aceitar convite por email
- Email delivery real (atualmente: reset token só no console.log)
