# Segurança — Arcvex

## Camadas de defesa

```
Requisição HTTP
    ↓
[1] middleware.js          ← Bloqueia sem sessão válida
    ↓
[2] Rate Limiting          ← Upstash Redis (por IP ou userId)
    ↓
[3] Validação Zod          ← Rejeita input malformado
    ↓
[4] Verificação de Role    ← Bloqueia sem permissão
    ↓
[5] Lógica de negócio      ← Nunca confiar no input
    ↓
[6] Mongoose Schema        ← Última linha de validação
```

## Autenticação

**NextAuth v5 com JWT (lib/auth.js)**
- Estratégia: JWT (stateless)
- Duração do token de acesso: **15 minutos**
- Refresh token: **30 dias**
- Hash de senha: **argon2id** (`memoryCost: 65536, timeCost: 3, parallelism: 4`)

```js
// lib/auth.js (trecho)
export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: 'jwt', maxAge: 60 * 15 },
  providers: [Credentials({
    async authorize(credentials, req) {
      const ip = req.headers.get('x-forwarded-for') ?? 'unknown'
      await checkRateLimit(`login:${ip}`, 5, '15m')
      // ...
      const valid = await verify(parsed.data.password, user.passwordHash)
      if (!valid) return null
      return { id: user._id.toString(), email: user.email, roles: user.roles }
    }
  })],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.roles = user.roles
      return token
    }
  }
})
```

## Headers de segurança (next.config.js)

```js
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  },
]
```

## Rate Limiting (lib/ratelimit.js)

```js
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
})

export const loginLimiter = new Ratelimit({
  redis, limiter: Ratelimit.slidingWindow(5, '15m'),
})

export const apiLimiter = new Ratelimit({
  redis, limiter: Ratelimit.slidingWindow(60, '1m'),
})

export async function checkRateLimit(key, limit, window) {
  const { success, reset } = await loginLimiter.limit(key)
  if (!success) {
    const retryAfter = Math.ceil((reset - Date.now()) / 1000)
    throw Object.assign(new Error('Rate limit excedido'), {
      code: 'RATE_LIMITED', retryAfter
    })
  }
}
```

## Top 15 controles obrigatórios

| # | Controle | Implementado em |
|---|---------|----------------|
| 1 | Argon2id para senhas | `lib/crypto.js` |
| 2 | JWT com expiração curta (15min) | `lib/auth.js` |
| 3 | Rate limiting em login | `lib/ratelimit.js` |
| 4 | Validação Zod em todo input | `lib/validations.js` |
| 5 | HTTPS + HSTS obrigatório | `next.config.js` |
| 6 | CSP restritivo | `next.config.js` |
| 7 | X-Frame-Options: DENY | `next.config.js` |
| 8 | Proteção CSRF (NextAuth nativo) | automático |
| 9 | Sem user enumeration em forgot-password | `api/auth/forgot-password` |
| 10 | Soft delete de usuários (isActive) | `models/User.js` |
| 11 | Audit log de todas as ações em módulos | `models/ModuleLog.js` |
| 12 | Permissões verificadas por endpoint | `core/permissions/check.js` |
| 13 | Mongoose schema validation como última barreira | todos os models |
| 14 | Variáveis sensíveis apenas em `.env.local` | `.env.example` documenta |
| 15 | `permission:denied` logado via EventBus | `core/permissions/check.js` |

## OWASP Top 10 — cobertura por controle

| # | Categoria OWASP | Controle no Arcvex |
|---|----------------|-------------------|
| A01 | Broken Access Control | RBAC com `hasPermission()` em todo endpoint; `middleware.js` bloqueia sem sessão |
| A02 | Cryptographic Failures | argon2id para senhas; HTTPS+HSTS obrigatório; JWT curto (15min); secrets só em `.env.local` |
| A03 | Injection | Mongoose ORM (sem SQL); Zod sanitiza input; nunca interpolar user input em queries |
| A04 | Insecure Design | RBAC granular; EventBus isola módulos; single-tenant no MVP |
| A05 | Security Misconfiguration | `next.config.js` com headers; `.env.example` sem secrets reais; `NODE_ENV=production` no deploy |
| A06 | Vulnerable Components | `npm audit` no CI; dependências atualizadas na Fase 6; Dependabot no GitHub |
| A07 | Auth and Session Failures | JWT 15min; rate limit login; argon2id; sem user enumeration |
| A08 | Software and Data Integrity | `module.json` validado antes de instalar; GitHub Releases com checksums |
| A09 | Logging and Monitoring | `ModuleLog` para operações de módulo; `permission:denied` via EventBus; Sentry na Fase 6 |
| A10 | Server-Side Request Forgery | Marketplace só acessa URL allowlistada do registry; sem fetch de URL arbitrária do usuário |

---

## Controles por categoria

### Autenticação e sessão
- `argon2id` com `memoryCost: 65536, timeCost: 3, parallelism: 4` (equivalente a bcrypt cost 12+)
- JWT access token: **15 minutos**
- Refresh token: **30 dias** (em cookie httpOnly, secure, sameSite=strict)
- Rate limit login: 5 tentativas / 15 min / IP (sliding window)
- Rate limit register: 3 tentativas / 1 hora / IP
- forgot-password: resposta sempre igual, independente de o email existir
- Tokens de reset de senha: UUID v4, expiram em 1 hora, uso único
- `isActive: false` impede login mesmo com senha correta

### Validação de input (Zod)
```js
// lib/validations.js — schemas reutilizáveis

export const emailSchema = z.string().email().toLowerCase().trim()

export const passwordSchema = z
  .string()
  .min(8, 'Mínimo 8 caracteres')
  .regex(/[A-Z]/, 'Deve conter letra maiúscula')
  .regex(/[0-9]/, 'Deve conter número')
  .regex(/[^A-Za-z0-9]/, 'Deve conter símbolo')

export const paginationSchema = z.object({
  page:  z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export const mongoIdSchema = z.string().regex(/^[0-9a-fA-F]{24}$/, 'ID inválido')
```

### Proteção contra injeção no MongoDB
```js
// ❌ NUNCA — user input direto na query
await User.find({ name: req.query.name })

// ✅ CORRETO — validar com Zod antes
const { name } = searchSchema.parse({ name: req.query.name })
await User.find({ name: new RegExp(escapeRegex(name), 'i') })

// Helper para escapar regex
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
```

### XSS e Content Security Policy
- Tailwind + React escapam output por padrão (sem `dangerouslySetInnerHTML` sem sanitização)
- CSP bloqueia scripts externos não declarados
- shadcn/ui não usa innerHTML
- Módulos que renderizam conteúdo HTML do usuário devem usar `DOMPurify`

```js
// Se um módulo precisar renderizar HTML de usuário:
import DOMPurify from 'isomorphic-dompurify'
const safe = DOMPurify.sanitize(userHtml, { ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p'] })
```

### Upload de arquivos
Módulos que aceitam upload devem:
```js
// Validações obrigatórias
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

if (!ALLOWED_TYPES.includes(file.type)) throw new Error('Tipo não permitido')
if (file.size > MAX_SIZE) throw new Error('Arquivo muito grande')

// Nunca confiar no nome original — gerar nome seguro
const ext = path.extname(file.name).toLowerCase()
const safeName = `${crypto.randomUUID()}${ext}`
```

### Informações sensíveis
```js
// ❌ NUNCA retornar no response
{ passwordHash, resetToken, __v }

// ✅ Usar .select() no Mongoose
const user = await User.findById(id).select('-passwordHash -resetToken')

// ✅ Ou .toJSON() com transform
UserSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.passwordHash
    delete ret.__v
    return ret
  }
})
```

### Variáveis de ambiente
```env
# .env.local (NUNCA commitar)
MONGODB_URI=mongodb+srv://...
AUTH_SECRET=string-aleatoria-minimo-32-chars
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...

# .env.example (commitar — sem valores reais)
MONGODB_URI=mongodb://localhost:27017/arcvex
AUTH_SECRET=TROQUE-POR-STRING-ALEATORIA-SEGURA
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

Gerar `AUTH_SECRET` seguro:
```bash
openssl rand -base64 32
```

### Segurança do módulo installer
```js
// installer.js — validações antes de instalar
const ALLOWED_REGISTRY_DOMAIN = 'github.com/arcvex-dev'

function validateDownloadUrl(url) {
  const parsed = new URL(url)
  if (!parsed.hostname.endsWith('github.com')) throw new Error('Domínio não permitido')
  if (!url.includes(ALLOWED_REGISTRY_DOMAIN) && !isVerifiedModule) {
    throw new Error('Módulo não verificado — instale manualmente ou via PR no registry')
  }
}
```

---

## Checklist de segurança por módulo

Ao criar ou revisar um módulo, verifique:

- [ ] Todo endpoint valida permissão com `hasPermission()`
- [ ] Todo input passa por schema Zod antes de qualquer operação
- [ ] Queries do MongoDB têm filtros adequados (sem `{}` aberto)
- [ ] Input de usuário nunca vai direto para query (risco de NoSQL injection)
- [ ] Nenhum campo sensível retornado no response (`passwordHash`, tokens)
- [ ] Arquivos enviados por upload são validados (tipo MIME + tamanho)
- [ ] HTML de usuário sanitizado com DOMPurify se `innerHTML` for necessário
- [ ] Eventos emitidos não expõem dados sensíveis (senha, token)
- [ ] `onUninstall` remove dados sensíveis do banco
- [ ] Sem `console.log` de dados de usuário em produção

## Checklist de segurança pré-deploy (Fase 6)

- [ ] `npm audit` sem vulnerabilidades críticas ou altas
- [ ] `.env.local` não está no repositório (verificar `.gitignore`)
- [ ] `NODE_ENV=production` configurado no servidor
- [ ] MongoDB com autenticação ativada (sem acesso público)
- [ ] Firewall: MongoDB não exposto na internet (apenas localhost ou VPN)
- [ ] HTTPS configurado (certificado Let's Encrypt ou Vercel automático)
- [ ] Logs de erro não vazam stack traces para o cliente
- [ ] Sentry ou similar configurado para monitorar erros em produção

## Documentação pendente pós-desenvolvimento

<!-- TODO: criar após desenvolvimento -->
- Resultado de pentest externo (contratar antes do v1.0.0 público)
- Plano de resposta a incidentes (o que fazer se houver breach)
- Política de disclosure de vulnerabilidades (security.txt)
- `docs/TESTING.md` com casos de teste de segurança
