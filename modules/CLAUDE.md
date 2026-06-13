# Purpose
Pasta onde módulos instalados ficam em disco. Gerenciada pelo runtime — não versionar.

# Responsibilities
- Armazenar código de módulos instalados via marketplace
- Servir como destino do installer (Fase 3)
- Permitir desenvolvimento local de módulos (copiar aqui para testar)

# Current State
Fase 1: pasta vazia (apenas este CLAUDE.md).
Nenhum módulo instalado.

# Architecture Decisions
- Collection prefix obrigatório: `[moduleId]_[recurso]` (ex: `crm_contacts`)
- Todo módulo exporta `default { metadata, register, onInstall, onUninstall, onEnable, onDisable }`
- Sem imports diretos entre módulos — apenas EventBus

# Dependencies
- `core/modules/loader.js` (Fase 2) carrega módulos desta pasta
- `models/Module.js` (Fase 2) registra estado dos módulos

# Next Steps
- Fase 2: loader.js vai ler esta pasta no boot
- Fase 4: primeiro módulo real (crm) instalado aqui
