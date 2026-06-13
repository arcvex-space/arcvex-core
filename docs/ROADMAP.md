# Roadmap de Desenvolvimento — Arcvex

Ordem recomendada para construir o sistema do zero até produção.
Cada fase é independente e entregável — não inicie a próxima sem concluir a anterior.

---

## Fase 1 — Fundação (Core App) `~ 4–6 semanas`

**Objetivo:** Ter um Next.js funcional com auth, usuários e banco.

### Tarefas
- [ ] Criar projeto Next.js com App Router (`npx create-next-app@latest`)
- [ ] Configurar Tailwind v4 + shadcn/ui
- [ ] Configurar MongoDB Atlas (ou local via Docker)
- [ ] Implementar `lib/db.js` singleton
- [ ] Criar models: `User.js`, `Role.js`
- [ ] Implementar `lib/auth.js` (NextAuth v5 + Credentials)
- [ ] Implementar `lib/ratelimit.js` (Upstash Redis)
- [ ] Implementar `lib/crypto.js` (argon2id hash + verify)
- [ ] Implementar `lib/validations.js` (schemas Zod reutilizáveis)
- [ ] Criar seeds: roles `admin` e `user`
- [ ] Páginas: `/login`, `/register`, `/forgot-password`, `/reset-password/[token]`
- [ ] `middleware.js` protegendo rotas `(dashboard)`
- [ ] Dashboard home vazio (autenticado)
- [ ] API: `/api/auth/*`, `/api/users`, `/api/roles`
- [ ] **[SEGURANÇA]** Configurar security headers no `next.config.js` (CSP, HSTS, X-Frame-Options)
- [ ] **[SEGURANÇA]** Rate limit no login: 5 tentativas / 15 min por IP
- [ ] **[SEGURANÇA]** Rate limit no register: 3 tentativas / 1h por IP
- [ ] **[SEGURANÇA]** forgot-password sem revelar se email existe (anti-enumeration)
- [ ] **[SEGURANÇA]** CSRF: verificar que NextAuth v5 protege automaticamente
- [ ] **[SEGURANÇA]** Validação Zod em TODOS os Route Handlers (sem exceção)
- [ ] **[SEGURANÇA]** Nenhum campo `passwordHash` retornado em nenhuma resposta
- [ ] `.env.example` com todas as variáveis documentadas

**Entregável:** Login → dashboard → logout funcionando. CRUD de usuários e roles. Segurança de auth validada.

---

## Fase 2 — Motor de Módulos `~ 3–4 semanas`

**Objetivo:** Core capaz de carregar, registrar e listar módulos.

### Tarefas
- [ ] Criar model `Module.js` e `ModuleLog.js`
- [ ] Implementar `core/events/bus.js` (EventBus)
- [ ] Implementar `core/modules/loader.js` (lê pasta `modules/`)
- [ ] Implementar `core/modules/registry.js` (registro em memória)
- [ ] Implementar `core/permissions/check.js` (RBAC)
- [ ] API: `/api/modules` (listar, toggle, config)
- [ ] Emitir eventos `core:module:*` no installer
- [ ] Página admin: `/settings/modules` (lista de módulos)
- [ ] Sidebar dinâmica (carrega itens de menu dos módulos ativos)
- [ ] Escrever módulo de exemplo vazio para testar o loader
- [ ] **[SEGURANÇA]** `permission:denied` emitido e logado via EventBus
- [ ] **[SEGURANÇA]** Audit log (`ModuleLog`) em toda operação de módulo
- [ ] **[SEGURANÇA]** Verificação de permissão em TODOS os endpoints protegidos
- [ ] **[SEGURANÇA]** Nenhuma query MongoDB sem filtro adequado (sem `{}` aberto)
- [ ] **[SEGURANÇA]** Rate limit geral: 60 req / 1 min por userId

**Entregável:** Um módulo de exemplo aparece no menu após ser colocado em `modules/`. Audit log funcionando.

---

## Fase 3 — Marketplace `~ 3–4 semanas`

**Objetivo:** Instalar módulos a partir de um registry remoto.

### Tarefas
- [ ] Criar repositório `arcvex-dev/registry` no GitHub
- [ ] Escrever `registry.json` inicial (estrutura vazia)
- [ ] Implementar `core/modules/installer.js` (download + extração)
- [ ] API: `/api/modules/install`, `/api/modules/[id]` DELETE, `/api/modules/[id]/update`
- [ ] API: `/api/marketplace` (lê registry + cache MongoDB)
- [ ] Página: `/marketplace` com lista de módulos disponíveis
- [ ] UI: botão Instalar → loading → confirmação
- [ ] Verificação de dependências antes de instalar
- [ ] Verificação de `minCoreVersion` do módulo

**Entregável:** Admin instala módulo pelo marketplace com 1 clique.

---

## Fase 4 — Primeiro Módulo Real `~ 4–6 semanas`

**Objetivo:** Construir o módulo CRM como referência de implementação.

### Tarefas
- [ ] Criar repositório `arcvex-dev/module-crm`
- [ ] Seguir estrutura padrão (ver [SDK.md](SDK.md))
- [ ] Implementar `module.json` completo
- [ ] Models: `Contact.js`, `Deal.js` (prefixo `crm_`)
- [ ] Páginas: `/crm`, `/crm/contacts`, `/crm/deals`
- [ ] API própria do módulo: `/api/crm/*`
- [ ] Escutar `core:user:deleted` → limpar dados
- [ ] Emitir `crm:deal:won`, `crm:contact:created`
- [ ] Configurar GitHub Actions para build e release
- [ ] Publicar v1.0.0 como GitHub Release (zip)
- [ ] Adicionar ao `registry.json`
- [ ] Testar instalação completa via marketplace

**Entregável:** CRM disponível no marketplace, instalável e funcional.

---

## Fase 5 — SDK e CLI `~ 3–4 semanas`

**Objetivo:** Permitir que desenvolvedores externos criem módulos com facilidade.

### Tarefas
- [ ] Publicar `@arcvex/sdk` no npm
- [ ] CLI: `npx arcvex create-module` (scaffold interativo)
- [ ] CLI: `arcvex validate` (valida `module.json`)
- [ ] CLI: `arcvex dev` (roda módulo com Core em modo dev)
- [ ] Escrever [SDK.md](SDK.md) completo com exemplos
- [ ] Template de repositório no GitHub (use-this-template)
- [ ] Documentação pública em arcvex.dev

**Entregável:** Desenvolvedor externo cria e publica módulo sem precisar de ajuda.

---

## Fase 6 — Produção `~ 2–3 semanas`

**Objetivo:** Deploy seguro e monitorável.

### Tarefas
- [ ] Configurar deploy no Vercel (ou VPS com PM2)
- [ ] MongoDB Atlas com backups automáticos
- [ ] Configurar domínio arcvex.dev
- [ ] Logs e monitoramento (Sentry ou similar)
- [ ] `docs/DEPLOYMENT.md` ← **criar nesta fase**
- [ ] `docs/TESTING.md` com estratégia de testes ← **criar nesta fase**
- [ ] Configurar CI/CD com GitHub Actions
- [ ] Load testing básico antes do lançamento público

**Entregável:** Plataforma em produção, monitorada e com backups.

---

## Ordem crítica de decisões (antes de codar)

1. ✅ Stack definida (Next.js + MongoDB + NextAuth v5)
2. ✅ Estratégia de módulos (npm local + dynamic import)
3. ✅ EventBus em memória (Node.js EventEmitter)
4. ✅ RBAC com permissões granulares
5. ✅ Distribuição via GitHub Releases + registry.json
6. ✅ Single-tenant no MVP (multi-tenant na v2)
7. ⬜ Estratégia de testes (definir na Fase 1)
8. ⬜ Provedor de email para convites/reset (definir na Fase 1)
9. ⬜ CDN para assets de módulos (definir na Fase 3)

---

## Marcos de versão

| Versão | Conteúdo | Meta |
|--------|---------|------|
| `v0.1.0` | Core + Auth + Usuários | Fim da Fase 1 |
| `v0.2.0` | Motor de módulos + EventBus | Fim da Fase 2 |
| `v0.3.0` | Marketplace funcional | Fim da Fase 3 |
| `v0.5.0` | Módulo CRM disponível | Fim da Fase 4 |
| `v0.8.0` | SDK + CLI publicados | Fim da Fase 5 |
| `v1.0.0` | Produção + documentação completa | Fim da Fase 6 |
