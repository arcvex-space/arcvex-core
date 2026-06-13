# Arquitetura — Arcvex

## Princípio fundamental

> **O Core nunca conhece os módulos pelo nome.**
> A comunicação acontece sempre por contratos — o módulo se registra no Core, não o contrário.

## Visão geral

```
GitHub (arcvex-dev/registry)
       │  registry.json
       ▼
┌──────────────────────────────────────────────────┐
│                  CORE APP (Next.js)              │
│                                                  │
│  ┌──────────┐  ┌────────────┐  ┌─────────────┐  │
│  │   Auth   │  │  Modules   │  │  Marketplace│  │
│  │  Users   │  │  Manager   │  │     (UI)    │  │
│  │  Roles   │  │  Loader    │  └─────────────┘  │
│  └──────────┘  └─────┬──────┘                   │
│                      │ EventBus                  │
└──────────────────────│──────────────────────────┘
                       │ carrega
         ┌─────────────┼─────────────┐
         ▼             ▼             ▼
   ┌──────────┐  ┌──────────┐  ┌──────────┐
   │  module  │  │  module  │  │  module  │
   │   crm    │  │ finance  │  │   blog   │
   │ routes   │  │ routes   │  │ routes   │
   │ models   │  │ models   │  │ models   │
   │ events   │  │ events   │  │ events   │
   └──────────┘  └──────────┘  └──────────┘
   GitHub Rel.   GitHub Rel.   GitHub Rel.
```

## Decisões de design

### 1. Estratégia de carregamento de módulos

**Decisão:** npm package local com `dynamic import()`

**Alternativas consideradas:**
| Opção | Prós | Contras | Decisão |
|-------|------|---------|---------|
| npm package (escolhida) | Simples, Next.js nativo, hot reload | Reinicia servidor ao instalar | ✅ MVP |
| Microsserviços | Isolamento total | Infra complexa, latência | ❌ v2+ |
| iframe sandbox | Isolamento de UI | Limitado, sem SSR | ❌ descartado |

O instalador (`core/modules/installer.js`) baixa o módulo, coloca em `modules/[id]/`,
cria o registro no MongoDB e reinicia o processo Next.js em produção via PM2/Forever.

### 2. Comunicação entre módulos

**Decisão:** EventBus singleton em memória (`core/events/bus.js`)

Módulos jamais se importam diretamente. Toda comunicação é assíncrona via eventos:

```
module-crm                    module-finance
     │                              │
     │  emitEvent('crm:deal:won')   │
     │ ──────────────────────────►  │
     │                              │  onEvent('crm:deal:won', ...)
     │                              │  → cria fatura automaticamente
```

Namespace obrigatório: `[moduleId]:[recurso]:[ação]` → `crm:deal:won`

### 3. Permissões (RBAC)

Modelo: **Role-Based Access Control** com permissões granulares por módulo.

```
User ──many-to-many──► Role ──many-to-many──► Permission
                                                   │
                                              moduleId:recurso:ação
                                              ex: "crm:contacts:write"
```

- Roles do sistema (`isSystem: true`): `admin` e `user` (não deletáveis)
- Módulos registram suas próprias permissões no `module.json`
- Core verifica via `core/permissions/check.js` antes de cada Route Handler

### 4. Marketplace e distribuição

```
Developer                  GitHub                    Core App
    │                        │                          │
    │  git push + tag v1.0   │                          │
    │ ──────────────────────►│                          │
    │                        │  GitHub Actions          │
    │                        │  → gera zip do módulo    │
    │  PR para registry.json │                          │
    │ ──────────────────────►│  após merge              │
    │                        │ ─────────────────────────►
    │                        │                          │ /api/marketplace
    │                        │                          │ lê registry.json
```

O `registry.json` é a fonte de verdade do marketplace. O Core busca esse arquivo periodicamente
e mantém cache local. Instalação faz download do zip da GitHub Release correspondente.

### 5. Multi-tenancy

**Decisão para MVP:** single-tenant (uma instalação = uma organização).

Multi-tenant será suportado na v2 através de um campo `orgId` nos models. A arquitetura já prevê
isso — nunca faça queries sem filtro de tenant quando `orgId` existir.

## Contratos e interfaces

### Contrato de um módulo
Todo módulo exporta um objeto padrão de `index.js`:

```js
export default {
  metadata: { /* conteúdo do module.json */ },
  register(core) {
    // core.router.add(routes)
    // core.menu.add(items)
    // core.events.on('...', handler)
    // core.permissions.register(['perm:key'])
  },
  async onInstall(db) { /* migrations iniciais */ },
  async onUninstall(db) { /* limpeza */ },
  async onEnable() { /* ativa listeners */ },
  async onDisable() { /* remove listeners */ },
}
```

### Formato module.json
```json
{
  "id": "crm",
  "name": "CRM",
  "version": "1.2.0",
  "minCoreVersion": "1.0.0",
  "author": "acme",
  "description": "Gerenciamento de clientes e pipeline de vendas",
  "icon": "assets/icon.svg",
  "category": "vendas",
  "tags": ["crm", "clientes", "vendas"],
  "dependencies": [],
  "permissions": ["crm:contacts:read", "crm:contacts:write", "crm:deals:read"],
  "emits": ["crm:deal:won", "crm:contact:created"],
  "listens": ["user:delete", "finance:payment:created"],
  "routes": ["/crm", "/crm/contacts", "/crm/deals"],
  "menuItems": [
    { "label": "CRM", "icon": "users", "path": "/crm", "order": 10 }
  ]
}
```

## Fluxo de inicialização do Core

```
1. next dev / next start
2. middleware.js intercepta todas as rotas
3. lib/db.js → conecta MongoDB (singleton)
4. core/modules/loader.js → lê pasta modules/
5. Para cada módulo habilitado no banco:
   a. dynamic import('../../modules/[id]/index.js')
   b. chama module.register(coreAPI)
   c. registra rotas, menus e permissions
6. App fica disponível com todos os módulos ativos
```

## Segurança por camadas

```
Request
  │
  ▼
middleware.js          ← Bloqueia rotas sem sessão válida
  │
  ▼
Route Handler          ← Rate limit + validação Zod
  │
  ▼
Service / Core         ← Verifica permissions específicas
  │
  ▼
MongoDB                ← Mongoose schemas com validação
```

## Referências

- Detalhes dos schemas: [DATA-MODELS.md](DATA-MODELS.md)
- Endpoints completos: [API.md](API.md)
- Sistema de eventos: [EVENTS.md](EVENTS.md)
- Como criar módulos: [SDK.md](SDK.md)
