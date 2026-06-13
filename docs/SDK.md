# SDK — Como Criar Módulos Arcvex

## Início rápido

```bash
npx arcvex create-module
# → wizard interativo cria a estrutura completa
```

Ou clone o template manualmente:
```bash
git clone https://github.com/arcvex-dev/module-template.git module-meu-modulo
cd module-meu-modulo
npm install
```

---

## Estrutura de um módulo

```
module-blog/
├── index.js               ← Ponto de entrada obrigatório
├── module.json            ← Manifesto (metadados + contrato)
├── assets/
│   └── icon.svg           ← Ícone (80×80, SVG)
├── models/
│   └── Post.js            ← Schemas Mongoose (prefixar: blog_posts)
├── routes/
│   └── index.js           ← Definição de rotas (paths + components)
├── pages/
│   ├── index.jsx           ← /blog (lista de posts)
│   └── [id].jsx            ← /blog/[id] (detalhe)
├── api/
│   └── posts/
│       └── route.js        ← /api/blog/posts (Route Handler)
└── README.md              ← Documentação do módulo
```

---

## module.json — Manifesto completo

```json
{
  "id": "blog",
  "name": "Blog",
  "version": "1.0.0",
  "minCoreVersion": "1.0.0",
  "author": "arcvex-dev",
  "description": "Publicação de posts e artigos",
  "icon": "assets/icon.svg",
  "category": "conteúdo",
  "tags": ["blog", "posts", "conteúdo", "cms"],
  "homepage": "https://github.com/arcvex-dev/module-blog",
  "license": "MIT",

  "dependencies": [],

  "permissions": [
    "blog:posts:read",
    "blog:posts:write",
    "blog:posts:delete",
    "blog:settings:manage"
  ],

  "emits": [
    "blog:post:published",
    "blog:post:deleted"
  ],

  "listens": [
    "core:user:deleted"
  ],

  "routes": [
    "/blog",
    "/blog/[id]",
    "/blog/new",
    "/blog/settings"
  ],

  "menuItems": [
    {
      "label": "Blog",
      "icon": "file-text",
      "path": "/blog",
      "order": 20,
      "permission": "blog:posts:read",
      "children": [
        { "label": "Posts", "path": "/blog", "order": 1 },
        { "label": "Novo Post", "path": "/blog/new", "order": 2,
          "permission": "blog:posts:write" }
      ]
    }
  ]
}
```

---

## index.js — Ponto de entrada

```js
// module-blog/index.js
import { onEvent, emitEvent } from '@core/events/bus'
import Post from './models/Post.js'

const metadata = (await import('./module.json', { assert: { type: 'json' } })).default

export default {
  metadata,

  register(core) {
    // Registrar itens de menu dinamicamente
    metadata.menuItems.forEach(item => core.menu.add(item))

    // Registrar rotas
    metadata.routes.forEach(path => core.router.add(path))

    // Escutar eventos de outros módulos
    onEvent('core:user:deleted', async ({ userId }) => {
      try {
        await Post.updateMany(
          { authorId: userId },
          { $set: { authorId: null, authorName: '[usuário removido]' } }
        )
      } catch (err) {
        console.error('[blog] Erro ao anonimizar posts:', err)
      }
    })
  },

  async onInstall(db) {
    // Rodado uma vez ao instalar
    // Crie índices, dados iniciais, etc.
    await Post.createIndexes()
  },

  async onUninstall(db) {
    // Limpeza ao desinstalar
    // NÃO delete dados por padrão — deixe o admin decidir
    console.log('[blog] Módulo desinstalado. Posts mantidos no banco.')
  },

  async onEnable() {
    // Reinicia listeners se necessário
  },

  async onDisable() {
    // Remove listeners para não processar eventos enquanto inativo
  },
}
```

---

## Criando um Route Handler no módulo

```js
// module-blog/api/posts/route.js
import { auth } from '@/lib/auth'
import { hasPermission } from '@/core/permissions/check'
import { connectDB } from '@/lib/db'
import { z } from 'zod'
import Post from '../../models/Post.js'
import { emitEvent } from '@core/events/bus'

const createPostSchema = z.object({
  title:   z.string().min(3).max(200).trim(),
  content: z.string().min(10),
  tags:    z.array(z.string()).optional().default([]),
})

export async function POST(request) {
  const session = await auth()
  if (!session) return Response.json(
    { success: false, error: { code: 'UNAUTHORIZED', message: 'Não autenticado' } },
    { status: 401 }
  )

  await hasPermission(session, 'blog:posts:write') // lança 403 se não tiver

  const body = await request.json()
  const parsed = createPostSchema.safeParse(body)
  if (!parsed.success) return Response.json(
    { success: false, error: {
        code: 'VALIDATION_ERROR',
        message: parsed.error.errors[0].message,
        field: parsed.error.errors[0].path[0]
    }},
    { status: 422 }
  )

  await connectDB()
  const post = await Post.create({
    ...parsed.data,
    authorId: session.user.id,
    authorName: session.user.name,
    publishedAt: null,
  })

  emitEvent('blog:post:created', { postId: post._id, authorId: post.authorId })

  return Response.json({ success: true, data: post }, { status: 201 })
}
```

---

## Model de um módulo

```js
// module-blog/models/Post.js
import mongoose from 'mongoose'

const PostSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  content:     { type: String, required: true },
  tags:        [{ type: String }],
  authorId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  authorName:  { type: String },
  publishedAt: { type: Date, default: null },
  slug:        { type: String, unique: true, sparse: true },
}, { timestamps: true })

PostSchema.index({ publishedAt: -1 })
PostSchema.index({ tags: 1 })

// Prefixar collection para evitar colisões com outros módulos
export default mongoose.models['blog_posts']
  || mongoose.model('blog_posts', PostSchema)
```

---

## Publicando no marketplace

### 1. Configure o GitHub Actions

```yaml
# .github/workflows/release.yml
name: Release Module

on:
  push:
    tags: ['v*']

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Validar module.json
        run: npx arcvex validate
      - name: Criar zip do módulo
        run: |
          zip -r module-blog-${{ github.ref_name }}.zip . \
            --exclude ".git/*" --exclude "node_modules/*" --exclude ".github/*"
      - name: Criar GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          files: module-blog-*.zip
```

### 2. Adicione ao registry.json

```json
{
  "id": "blog",
  "name": "Blog",
  "version": "1.0.0",
  "author": "seu-github",
  "description": "Publicação de posts e artigos",
  "category": "conteúdo",
  "tags": ["blog", "posts"],
  "icon": "https://raw.githubusercontent.com/seu-github/module-blog/main/assets/icon.svg",
  "homepage": "https://github.com/seu-github/module-blog",
  "download_url": "https://github.com/seu-github/module-blog/releases/download/v1.0.0/module-blog-v1.0.0.zip",
  "min_core_version": "1.0.0",
  "license": "MIT",
  "verified": false
}
```

### 3. Abra um PR para arcvex-dev/registry

O PR deve incluir:
- Entrada no `registry.json`
- Link para o repositório do módulo
- Descrição do que o módulo faz

---

## Checklist antes de publicar

- [ ] `module.json` válido (`arcvex validate` sem erros)
- [ ] Todas as permissões declaradas em `permissions`
- [ ] Eventos emitidos declarados em `emits`
- [ ] Eventos escutados declarados em `listens`
- [ ] `onUninstall` não deleta dados sem confirmação
- [ ] Nenhum `console.log` em produção (usar logger)
- [ ] Models prefixados com `[moduleId]_`
- [ ] Sem imports diretos de outros módulos
- [ ] README.md com instalação e screenshots
- [ ] Testes básicos passando

---

## Documentação pendente pós-desenvolvimento

<!-- TODO: criar após desenvolvimento -->
- Referência completa da `core API` (métodos de `core.menu`, `core.router`, etc.)
- Guia de migração de versões de módulos
- Guia de testes de módulos com jest
