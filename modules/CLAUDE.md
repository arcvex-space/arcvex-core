# Purpose
Pasta onde módulos instalados ficam em disco. Destino do installer.

# Current State
**Fase 2:** módulo `example/` presente (demonstração). Nenhum módulo real instalado.
O `loader.js` carrega módulos desta pasta cujo estado `enabled:true` esteja no banco.

# Architecture Decisions
- Collection prefix obrigatório: `[moduleId]_[recurso]` (ex: `crm_contacts`)
- Todo módulo exporta `default { metadata, register, onInstall, onUninstall, onEnable, onDisable }`
- Sem imports diretos entre módulos — apenas EventBus

# Next Steps (Fase 4)
- Módulo CRM instalado aqui via marketplace após publicar release no GitHub
