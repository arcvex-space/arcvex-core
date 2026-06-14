# Purpose
Ciclo de vida dos módulos: carregamento, registro, instalação e validação.

# Current State
**Fases 2 e 3 completas.**
- `registry.js` — Map singleton: `registerModule` · `getModule` · `getAllModules` · `unregisterModule` · `isRegistered` · `clearRegistry`
- `loader.js` — `loadModules(coreAPI)`: carrega módulos `enabled:true` do banco via dynamic import, chama `register(coreAPI)` se existir; erros por módulo são logados sem quebrar o boot
- `installer.js` — `fetchRegistry()` (cache 5min, requer `REGISTRY_URL`) · `clearRegistryCache()` · `extractZip(buffer, destPath)` · `installFromRegistry(moduleId, version, userId, { extractFn, readModuleJson })`
- `validator.js` — `validateModuleJson(json)`: valida semver, id regex, permissions format, menuItems path

# Architecture Decisions
- `installFromRegistry` aceita `extractFn`/`readModuleJson` injetáveis para testabilidade
- Verificações em ordem: registry → minCoreVersion → conflito → dependências → download → validação
- `coreAPI` passado ao `register()`: `{ emitEvent, onEvent, registerPermission }`

# Dependencies
`models/Module.js` · `models/ModuleLog.js` · `core/events/bus.js` · `lib/db.js` · `adm-zip`
