# Purpose
Gerencia ciclo de vida dos módulos: carregamento, registro em memória, instalação.

# Responsibilities
- `loader.js` — lê `modules/` no boot, inicializa módulos habilitados
- `registry.js` — Map em memória: moduleId → módulo exportado
- `installer.js` — baixa zip, extrai, valida, registra no banco
- `validator.js` — valida `module.json` contra schema esperado

# Current State
**Não implementado — Fase 2.**
Diretório criado. Aguarda Fase 2 para implementação.

# Architecture Decisions
- Dynamic `import()` para carregar módulos — nunca `require()`
- Nunca reiniciar processo Node para carregar módulo em dev
- Nunca carregar módulo com `enabled: false` no banco
- coreAPI passado para `register(coreAPI)`: `{ menu, router, permissions, events }`

# Dependencies
- `models/Module.js` (Fase 2) · `core/events/bus.js` (Fase 2)

# Next Steps
- Fase 2: implementar loader.js, registry.js, installer.js
