# API REST — Contrato Completo

Base URL: `/api`
Autenticação: JWT via NextAuth v5 (cookie `next-auth.session-token`)
Todos os endpoints protegidos retornam `401` sem sessão válida.

## Formato padrão de resposta

```json
// Sucesso (2xx)
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "total": 42, "limit": 20 }
}

// Erro (4xx / 5xx)
{
  "success": false,
  "error": {
    "code": "SNAKE_CASE_CODE",
    "message": "Mensagem legível para o usuário",
    "field": null
  }
}
```

**Códigos de erro padronizados:**
| Código | HTTP | Significado |
|--------|------|-------------|
| `UNAUTHORIZED` | 401 | Sem sessão ou token expirado |
| `FORBIDDEN` | 403 | Sem permissão para a ação |
| `NOT_FOUND` | 404 | Recurso não existe |
| `VALIDATION_ERROR` | 422 | Dados inválidos (Zod) — `field` preenchido |
| `RATE_LIMITED` | 429 | Limite de requisições excedido |
| `MODULE_NOT_FOUND` | 404 | Módulo não instalado |
| `MODULE_CONFLICT` | 409 | Módulo já instalado ou dependência faltando |
| `INTERNAL_ERROR` | 500 | Erro inesperado |

---

## Autenticação — `/api/auth`

Gerenciado pelo NextAuth v5. Rotas automáticas em `/api/auth/[...nextauth]`.

| Método | Endpoint | Auth | Descrição |
|--------|----------|------|-----------|
| `POST` | `/api/auth/signin` | ❌ | Login com email + senha |
| `POST` | `/api/auth/signout` | ✅ | Logout, invalida sessão |
| `GET` | `/api/auth/session` | ❌ | Sessão atual (null se não logado) |

### Endpoints customizados de auth

| Método | Endpoint | Auth | Descrição |
|--------|----------|------|-----------|
| `POST` | `/api/auth/register` | ❌ | Cadastro de novo usuário |
| `POST` | `/api/auth/forgot-password` | ❌ | Envia email com link de reset |
| `POST` | `/api/auth/reset-password` | ❌ | Redefine senha com token |
| `POST` | `/api/auth/invite/accept` | ❌ | Aceita convite e define senha |

**POST /api/auth/register**
```json
// Body
{ "name": "João Silva", "email": "joao@empresa.com", "password": "Min8Chars!1" }

// Response 201
{ "success": true, "data": { "id": "...", "name": "João Silva", "email": "..." } }
```

**POST /api/auth/forgot-password**
```json
// Body
{ "email": "joao@empresa.com" }

// Response 200 (sempre, mesmo se email não existe — evita user enumeration)
{ "success": true, "data": { "message": "Se o email existir, você receberá o link." } }
```

---

## Usuários — `/api/users`

> Requer role `admin` para todos os endpoints exceto `/api/users/me`.

| Método | Endpoint | Auth | Permissão | Descrição |
|--------|----------|------|-----------|-----------|
| `GET` | `/api/users` | ✅ | `admin` | Lista usuários (paginado) |
| `POST` | `/api/users` | ✅ | `admin` | Cria usuário (sem convite) |
| `GET` | `/api/users/me` | ✅ | próprio | Perfil do usuário logado |
| `PATCH` | `/api/users/me` | ✅ | próprio | Atualiza nome/avatar |
| `GET` | `/api/users/[id]` | ✅ | `admin` | Detalhe do usuário |
| `PATCH` | `/api/users/[id]` | ✅ | `admin` | Atualiza dados |
| `DELETE` | `/api/users/[id]` | ✅ | `admin` | Remove + emite `user:delete` |
| `POST` | `/api/users/[id]/roles` | ✅ | `admin` | Atribui roles |
| `POST` | `/api/users/invite` | ✅ | `admin` | Envia convite por email |
| `PATCH` | `/api/users/[id]/activate` | ✅ | `admin` | Ativa/desativa conta |

**GET /api/users**
```
Query params:
  page=1        (default: 1)
  limit=20      (default: 20, max: 100)
  search=joão   (busca por nome ou email)
  role=admin    (filtra por role)
  active=true   (filtra por isActive)
```

**POST /api/users/[id]/roles**
```json
// Body
{ "roles": ["role_id_1", "role_id_2"] }

// Substitui todas as roles do usuário
```

---

## Roles — `/api/roles`

| Método | Endpoint | Auth | Permissão | Descrição |
|--------|----------|------|-----------|-----------|
| `GET` | `/api/roles` | ✅ | `admin` | Lista todas as roles |
| `POST` | `/api/roles` | ✅ | `admin` | Cria nova role |
| `GET` | `/api/roles/[id]` | ✅ | `admin` | Detalhe da role |
| `PATCH` | `/api/roles/[id]` | ✅ | `admin` | Atualiza nome/permissões |
| `DELETE` | `/api/roles/[id]` | ✅ | `admin` | Remove (bloqueia se `isSystem`) |

**POST /api/roles**
```json
// Body
{
  "name": "editor",
  "description": "Pode editar conteúdo mas não gerenciar usuários",
  "permissions": ["blog:posts:read", "blog:posts:write"]
}
```

---

## Módulos — `/api/modules`

> Requer role `admin` para todos os endpoints.

| Método | Endpoint | Auth | Descrição |
|--------|----------|------|-----------|
| `GET` | `/api/modules` | ✅ | Lista módulos instalados |
| `POST` | `/api/modules/install` | ✅ | Instala módulo por ID |
| `DELETE` | `/api/modules/[id]` | ✅ | Desinstala módulo |
| `PATCH` | `/api/modules/[id]/toggle` | ✅ | Ativa ou desativa |
| `POST` | `/api/modules/[id]/update` | ✅ | Atualiza para nova versão |
| `PATCH` | `/api/modules/[id]/config` | ✅ | Salva configurações do módulo |
| `GET` | `/api/modules/[id]/logs` | ✅ | Histórico de ações do módulo |

**POST /api/modules/install**
```json
// Body
{ "id": "crm", "version": "1.2.0" }

// Processo interno:
// 1. Verifica se já instalado → 409 se sim
// 2. Busca no registry.json o download_url
// 3. Baixa zip, extrai em modules/crm/
// 4. Valida module.json
// 5. Verifica dependências → 409 se faltam
// 6. Registra no banco (Module)
// 7. Emite module:installed
// 8. Reinicia loader (sem reiniciar o processo em dev)

// Response 201
{
  "success": true,
  "data": {
    "id": "crm",
    "name": "CRM",
    "version": "1.2.0",
    "enabled": true,
    "installedAt": "2026-06-13T..."
  }
}
```

**PATCH /api/modules/[id]/toggle**
```json
// Body
{ "enabled": false }

// Response 200
{ "success": true, "data": { "id": "crm", "enabled": false } }
```

---

## Marketplace — `/api/marketplace`

| Método | Endpoint | Auth | Descrição |
|--------|----------|------|-----------|
| `GET` | `/api/marketplace` | ✅ | Catálogo completo (com cache) |
| `GET` | `/api/marketplace/search` | ✅ | Busca por nome/tag/categoria |
| `POST` | `/api/marketplace/refresh` | ✅ | Força atualização do cache |

**GET /api/marketplace**
```
Query params:
  category=vendas
  tag=crm
  page=1
  limit=20
```

```json
// Response 200
{
  "success": true,
  "data": [
    {
      "id": "crm",
      "name": "CRM",
      "version": "1.2.0",
      "author": "arcvex-dev",
      "description": "...",
      "category": "vendas",
      "tags": ["crm", "clientes"],
      "installed": false,
      "installedVersion": null
    }
  ],
  "meta": { "total": 12, "cachedAt": "2026-06-13T..." }
}
```

---

## Configurações — `/api/settings`

| Método | Endpoint | Auth | Permissão | Descrição |
|--------|----------|------|-----------|-----------|
| `GET` | `/api/settings` | ✅ | `admin` | Configurações da instância |
| `PATCH` | `/api/settings` | ✅ | `admin` | Atualiza configurações |

```json
// PATCH /api/settings body
{
  "instanceName": "Minha Empresa",
  "allowRegistration": false,
  "defaultRole": "role_id_do_user"
}
```

---

## Rate Limits

| Endpoint | Limite | Janela |
|----------|--------|--------|
| `POST /api/auth/signin` | 5 req | 15 min (por IP) |
| `POST /api/auth/register` | 3 req | 1 hora (por IP) |
| `POST /api/auth/forgot-password` | 3 req | 1 hora (por IP) |
| Todos os outros endpoints autenticados | 60 req | 1 min (por userId) |
| `GET /api/marketplace` | 10 req | 1 min (por userId) |

---

## Validação Zod (padrão para Route Handlers)

```js
// app/api/users/route.js
import { z } from 'zod'
import { connectDB } from '@/lib/db'
import { auth } from '@/lib/auth'

const createUserSchema = z.object({
  name:     z.string().min(2).max(100).trim(),
  email:    z.string().email().toLowerCase(),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
})

export async function POST(request) {
  const session = await auth()
  if (!session) return Response.json(
    { success: false, error: { code: 'UNAUTHORIZED', message: 'Não autenticado' } },
    { status: 401 }
  )

  const body = await request.json()
  const parsed = createUserSchema.safeParse(body)
  if (!parsed.success) return Response.json(
    { success: false, error: { code: 'VALIDATION_ERROR',
        message: parsed.error.errors[0].message,
        field: parsed.error.errors[0].path[0] } },
    { status: 422 }
  )

  await connectDB()
  // ... lógica de negócio
}
```

---

## Documentação pendente pós-desenvolvimento

<!-- TODO: criar após desenvolvimento -->
- Documentação OpenAPI/Swagger gerada automaticamente
- Collection Postman / Insomnia exportada
- Exemplos de integração com módulos externos
