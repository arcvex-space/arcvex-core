# Purpose
Módulo de demonstração — referência para desenvolvedores criarem módulos.

# Current State
Implementado: `module.json` (id: example, v0.1.0) + `index.js` (register + lifecycle hooks).
Não aparece no marketplace — marketplace lê o registry remoto, não a pasta local.
Para aparecer no marketplace: publicar zip como GitHub Release e adicionar ao `arcvex-registry/registry.json`.

# Architecture Decisions
- Sem models, sem routes — só demonstra `register()` e ciclo de vida
- `onEvent('core:module:installed')` como exemplo de escuta de evento
