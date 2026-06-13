# Data Models — Arcvex Core

Todos os schemas Mongoose do Core. Módulos criam seus próprios models em `modules/[id]/models/`.

> **Regra:** nunca referencie models de outros módulos diretamente. Use IDs e EventBus.

## models/User.js

```js
import mongoose from 'mongoose'

const UserSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true },
  email:        { type: String, required: true, unique: true,
                  lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  avatar:       { type: String, default: null },
  isActive:     { type: Boolean, default: true },
  roles:        [{ type: mongoose.Schema.Types.ObjectId, ref: 'Role' }],
  lastLoginAt:  { type: Date, default: null },
}, { timestamps: true })

UserSchema.index({ email: 1 })

export default mongoose.models.User || mongoose.model('User', UserSchema)
```

**Campos:**
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `name` | String | Nome de exibição |
| `email` | String | Único, normalizado lowercase |
| `passwordHash` | String | argon2id hash |
| `avatar` | String | URL ou null |
| `isActive` | Boolean | Soft delete — usuários inativos não fazem login |
| `roles` | ObjectId[] | Referências para Role |
| `lastLoginAt` | Date | Atualizado a cada login bem-sucedido |
| `createdAt` | Date | Auto (timestamps) |
| `updatedAt` | Date | Auto (timestamps) |

---

## models/Role.js

```js
import mongoose from 'mongoose'

const RoleSchema = new mongoose.Schema({
  name:        { type: String, required: true, unique: true },
  description: { type: String, default: '' },
  isSystem:    { type: Boolean, default: false },
  permissions: [{ type: String }],
}, { timestamps: true })

export default mongoose.models.Role || mongoose.model('Role', RoleSchema)
```

**Seeds obrigatórios** (rodar em `lib/seeds.js`):
```js
// Role admin — acesso total
{ name: 'admin', isSystem: true, permissions: ['*'],
  description: 'Administrador da plataforma' }

// Role user — sem permissões por padrão
{ name: 'user', isSystem: true, permissions: [],
  description: 'Usuário padrão' }
```

**Campos:**
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `name` | String | Único. Ex: `admin`, `editor`, `vendedor` |
| `description` | String | Descrição para a UI |
| `isSystem` | Boolean | `true` → não pode ser deletada |
| `permissions` | String[] | Ex: `['crm:contacts:read', 'crm:deals:write']`. `['*']` = admin total |

---

## models/Module.js

Registra os módulos instalados. Um documento por módulo instalado.

```js
import mongoose from 'mongoose'

const ModuleSchema = new mongoose.Schema({
  id:           { type: String, required: true, unique: true },
  name:         { type: String, required: true },
  version:      { type: String, required: true },
  author:       { type: String, required: true },
  description:  { type: String, default: '' },
  icon:         { type: String, default: null },
  category:     { type: String, default: 'outros' },
  enabled:      { type: Boolean, default: true },
  installedAt:  { type: Date, default: Date.now },
  config:       { type: mongoose.Schema.Types.Mixed, default: {} },
  dependencies: [{ type: String }],
  permissions:  [{ type: String }],
}, { timestamps: true })

export default mongoose.models.Module || mongoose.model('Module', ModuleSchema)
```

**Campos:**
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | String | ID canônico do `module.json`. Ex: `crm` |
| `name` | String | Nome de exibição |
| `version` | String | Semver instalado. Ex: `1.2.0` |
| `author` | String | GitHub user ou org |
| `enabled` | Boolean | `false` → módulo instalado mas não carregado |
| `installedAt` | Date | Timestamp da instalação |
| `config` | Mixed | JSON livre de configurações do módulo |
| `dependencies` | String[] | IDs dos módulos que este depende |
| `permissions` | String[] | Permissões que este módulo registra no sistema |

---

## models/ModuleLog.js

Audit log de todas as operações em módulos.

```js
import mongoose from 'mongoose'

const ModuleLogSchema = new mongoose.Schema({
  moduleId:    { type: String, required: true },
  action:      {
    type: String,
    enum: ['install', 'uninstall', 'enable', 'disable', 'update', 'config_change'],
    required: true,
  },
  fromVersion: { type: String, default: null },
  toVersion:   { type: String, default: null },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  meta:        { type: mongoose.Schema.Types.Mixed, default: {} },
}, { timestamps: true })

ModuleLogSchema.index({ moduleId: 1, createdAt: -1 })
ModuleLogSchema.index({ performedBy: 1 })

export default mongoose.models.ModuleLog || mongoose.model('ModuleLog', ModuleLogSchema)
```

**Campos:**
| Campo | Tipo | Descrição |
|-------|------|-----------|
| `moduleId` | String | ID do módulo afetado |
| `action` | Enum | Tipo de operação |
| `fromVersion` | String | Versão anterior (em updates) |
| `toVersion` | String | Versão nova (em updates) |
| `performedBy` | ObjectId | Usuário que realizou a ação |
| `meta` | Mixed | Dados extras (IP, motivo, etc.) |

---

## lib/db.js — Singleton de conexão

```js
import mongoose from 'mongoose'

const MONGODB_URI = process.env.MONGODB_URI

if (!MONGODB_URI) throw new Error('MONGODB_URI não definida no .env.local')

let cached = global.mongoose ?? { conn: null, promise: null }
global.mongoose = cached

export async function connectDB() {
  if (cached.conn) return cached.conn

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
    })
  }

  cached.conn = await cached.promise
  return cached.conn
}
```

Chame `await connectDB()` no início de cada Route Handler ou Server Action.

---

## Índices recomendados

Além dos índices declarados nos schemas, crie estes índices no MongoDB após o primeiro deploy:

```js
// Busca de usuários por nome (para autocomplete)
db.users.createIndex({ name: 'text', email: 'text' })

// Paginação de logs por módulo
db.modulelogs.createIndex({ moduleId: 1, createdAt: -1 })

// Busca de módulos por categoria
db.modules.createIndex({ category: 1, enabled: 1 })
```

---

## Models dos módulos (convenção)

Cada módulo cria seus próprios models em `modules/[id]/models/`:

```
modules/crm/
├── models/
│   ├── Contact.js    ← Schema próprio do CRM
│   └── Deal.js
```

**Convenção de nome de collection:** prefixar com o ID do módulo para evitar colisões.
```js
// modules/crm/models/Contact.js
const ContactSchema = new mongoose.Schema({ ... })
export default mongoose.models['crm_contacts']
  || mongoose.model('crm_contacts', ContactSchema)
```

---

## Documentação pendente pós-desenvolvimento

<!-- TODO: criar após desenvolvimento -->
- Migration guide (v1 → v2) quando campos forem alterados
- Estratégia de backup e restore do MongoDB
- Índices de performance após análise de queries reais
