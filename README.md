# Arcvex

> Plataforma modular open-source para construir aplicações completas através da instalação de módulos independentes.

[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-latest-black)](https://nextjs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-green)](https://mongoosejs.com)

## O que é o Arcvex

Em vez de construir um sistema monolítico com todas as funcionalidades embutidas, o Arcvex permite que você
comece com um **Core leve** e adicione apenas o que realmente precisa — como instalar extensões no VS Code.

```
┌─────────────────────────────────────────────┐
│              CORE APP (Next.js)             │
│  Auth · Usuários · Módulos · Marketplace   │
└──────────────────┬──────────────────────────┘
                   │ carrega módulos
       ┌───────────┼────────────┐
       ↓           ↓            ↓
  module-crm  module-fin   module-blog
  (vendas)    (financeiro) (conteúdo)
```

## Casos de uso
- Sistemas de gestão empresarial (ERP, CRM)
- Plataformas educacionais
- Portais comunitários
- Ferramentas de produtividade interna
- Qualquer aplicação que precise crescer modularmente

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Framework | Next.js (App Router) |
| Linguagem | JavaScript / JSX |
| Banco | MongoDB + Mongoose |
| Auth | NextAuth v5 (JWT) |
| UI | Tailwind v4 + shadcn/ui |
| Validação | Zod |
| Rate limit | Upstash Redis |
| Hashing | argon2id |

## Início rápido

```bash
# 1. Clone o repositório
git clone https://github.com/arcvex-dev/arcvex.git
cd arcvex

# 2. Instale dependências
npm install

# 3. Configure variáveis de ambiente
cp .env.example .env.local
# Edite .env.local com suas credenciais

# 4. Rode em desenvolvimento
npm run dev
```

### Variáveis de ambiente obrigatórias

```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/arcvex

# NextAuth v5
AUTH_SECRET=sua-chave-secreta-aqui
NEXTAUTH_URL=http://localhost:3000

# Upstash (rate limiting)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Marketplace registry
ARCVEX_REGISTRY_URL=https://raw.githubusercontent.com/arcvex-dev/registry/main/registry.json
```

## Estrutura do projeto

```
arcvex/
├── app/                    ← Next.js App Router
│   ├── (auth)/             ← Páginas públicas
│   │   ├── login/
│   │   ├── register/
│   │   └── reset-password/
│   ├── (dashboard)/        ← Páginas protegidas
│   │   ├── layout.js       ← Sidebar com menu dinâmico
│   │   ├── page.js         ← Dashboard home
│   │   └── settings/
│   └── api/                ← Route Handlers
│       ├── auth/[...nextauth]/
│       ├── users/
│       ├── modules/
│       └── marketplace/
├── core/                   ← Engine do sistema
│   ├── auth/
│   ├── modules/            ← loader, registry, installer
│   ├── events/             ← EventBus
│   └── permissions/
├── lib/                    ← Utilitários compartilhados
│   ├── db.js
│   ├── auth.js
│   ├── validations.js
│   └── ratelimit.js
├── models/                 ← Schemas Mongoose (Core)
│   ├── User.js
│   ├── Role.js
│   ├── Module.js
│   └── ModuleLog.js
├── modules/                ← Módulos instalados
│   └── (vazio no início)
├── middleware.js
├── CLAUDE.md
└── docs/                   ← Documentação técnica
```

## Documentação

| Documento | Conteúdo |
|-----------|---------|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Decisões arquiteturais |
| [DATA-MODELS.md](docs/DATA-MODELS.md) | Schemas Mongoose |
| [API.md](docs/API.md) | Contrato REST completo |
| [EVENTS.md](docs/EVENTS.md) | Sistema de eventos |
| [SECURITY.md](docs/SECURITY.md) | Guia de segurança |
| [ROADMAP.md](docs/ROADMAP.md) | Fases de desenvolvimento |
| [SDK.md](docs/SDK.md) | Como criar módulos |
| [USER-JOURNEYS.md](docs/USER-JOURNEYS.md) | Fluxos dos usuários |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Como contribuir |

## Contribuindo

Arcvex é open-source e aceita contribuições de módulos, correções e melhorias no Core.
Leia [CONTRIBUTING.md](CONTRIBUTING.md) antes de abrir um PR.

## Licença

MIT © 2026 Arcvex — [arcvex.dev](https://arcvex.dev)
