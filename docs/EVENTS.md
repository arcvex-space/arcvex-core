# Sistema de Eventos — EventBus

## Por que eventos?

Módulos não se conhecem em tempo de compilação. O único canal de comunicação permitido é o EventBus.
Isso garante que instalar, desinstalar ou desativar um módulo nunca quebre outros módulos.

## Implementação

**`core/events/bus.js`**
```js
import { EventEmitter } from 'events'

const bus = new EventEmitter()
bus.setMaxListeners(100)

export function emitEvent(name, data = {}) {
  bus.emit(name, { ...data, _emittedAt: Date.now() })
}

export function onEvent(name, handler) {
  bus.on(name, handler)
  return () => bus.off(name, handler) // cleanup function
}

export function onceEvent(name, handler) {
  bus.once(name, handler)
}
```

## Convenção de nomenclatura

Formato: `[moduleId]:[recurso]:[ação]`

```
✅ crm:contact:created
✅ finance:payment:confirmed
✅ core:module:installed
❌ contactCreated          ← sem namespace
❌ CRM_CONTACT_CREATED     ← não usar UPPER_SNAKE
```

O namespace `core:` é **reservado** para eventos emitidos pelo Core engine.

## Catálogo de eventos do Core

| Evento | Payload | Disparado quando |
|--------|---------|-----------------|
| `core:user:created` | `{ userId, email, name }` | Novo usuário cadastrado |
| `core:user:updated` | `{ userId, changes }` | Dados do usuário alterados |
| `core:user:deleted` | `{ userId, email }` | Usuário removido (antes da deleção) |
| `core:user:login` | `{ userId, ip, userAgent }` | Login bem-sucedido |
| `core:user:logout` | `{ userId }` | Logout explícito |
| `core:role:assigned` | `{ userId, roles }` | Roles atribuídas a usuário |
| `core:module:installed` | `{ moduleId, version, by }` | Módulo instalado |
| `core:module:uninstalled` | `{ moduleId, by }` | Módulo removido |
| `core:module:enabled` | `{ moduleId }` | Módulo ativado |
| `core:module:disabled` | `{ moduleId }` | Módulo desativado |
| `core:permission:denied` | `{ userId, permission, path }` | Acesso bloqueado (audit) |

## Como um módulo usa o EventBus

```js
// modules/crm/index.js
import { onEvent, emitEvent } from '@core/events/bus'

export default {
  metadata: { id: 'crm', ... },

  register(core) {
    // Escutar evento do Core
    onEvent('core:user:deleted', async ({ userId }) => {
      await Contact.deleteMany({ ownerId: userId })
      await Deal.deleteMany({ ownerId: userId })
    })

    // Escutar evento de outro módulo
    onEvent('finance:payment:confirmed', async (payment) => {
      await syncDealStatus(payment.referenceId, 'pago')
    })
  },
}

// Em um Route Handler do módulo:
async function createDeal(data, userId) {
  const deal = await Deal.create({ ...data, ownerId: userId })
  emitEvent('crm:deal:created', { dealId: deal._id, ownerId: userId })
  return deal
}
```

## Declaração no module.json

Módulos devem declarar os eventos que emitem e escutam:

```json
{
  "emits": ["crm:contact:created", "crm:deal:won"],
  "listens": ["core:user:deleted", "finance:payment:confirmed"]
}
```

Isso permite que o Core detecte conflitos e dependências entre módulos.

## Boas práticas

- **Handlers devem ser idempotentes** — podem ser chamados mais de uma vez
- **Não lance exceções em handlers** — use try/catch e logue erros
- **Cleanup obrigatório em `onDisable`** — remova listeners ao desativar o módulo
- **Payload imutável** — não modifique o objeto recebido no handler

```js
// ✅ Correto
onEvent('core:user:deleted', async (payload) => {
  try {
    await Contact.deleteMany({ ownerId: payload.userId })
  } catch (err) {
    console.error('[crm] Erro ao limpar contatos:', err)
  }
})

// ❌ Errado — modificar payload
onEvent('core:user:deleted', (payload) => {
  payload.handled = true // nunca faça isso
})
```
