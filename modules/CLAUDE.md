# Purpose
Pasta onde módulos instalados ficam em disco. Gerenciada pelo runtime.

# Responsibilities
- Armazenar código de módulos instalados
- Servir como destino do installer (Fase 3)
- Permitir desenvolvimento local (copiar aqui para testar)

# Current State
**Fase 2:** pasta vazia. loader.js já carrega módulos desta pasta no boot.
Nenhum módulo instalado ainda.

# Architecture Decisions
- Collection prefix obrigatório: `[moduleId]_[recurso]` (ex: `crm_contacts`)
- Todo módulo exporta `default { metadata, register, onInstall, onUninstall, onEnable, onDisable }`
- Sem imports diretos entre módulos — apenas EventBus

# Dependencies
- `core/modules/loader.js` carrega módulos desta pasta
- `models/Module.js` registra estado dos módulos

# Next Steps (Fase 4)
- Primeiro módulo real (crm) instalado aqui
