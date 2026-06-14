# Purpose
Gerencia ciclo de vida dos módulos: carregamento, registro em memória.

# Responsibilities
- `loader.js` — lê banco no boot, inicializa módulos habilitados via dynamic import
- `registry.js` — Map em memória: moduleId → módulo exportado

# Current State
**Fase 2 completa:** `loader.js` e `registry.js` implementados e testados.
- `registry.js`: `registerModule`, `getModule`, `getAllModules`, `unregisterModule`, `isRegistered`, `clearRegistry`
- `loader.js`: `loadModules(coreAPI)` — carrega módulos `enabled:true` do banco, chama `register(coreAPI)` se existir

# Architecture Decisions
- Dynamic `import()` para carregar módulos — nunca `require()`
- Erros de import individuais logados mas não lançados (loader não quebra)
- Registry é singleton (módulo-level Map)
- coreAPI passado para `register(coreAPI)`: `{ emitEvent, onEvent, registerPermission }`

# Dependencies
- `models/Module.js` · `core/events/bus.js` · `lib/db.js`

# Next Steps (Fase 3)
- `installer.js` — download de zip do marketplace, extração, validação
- `validator.js` — valida `module.json` contra schema
