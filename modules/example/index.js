import { createRequire } from 'module'
const require = createRequire(import.meta.url)
const moduleJson = require('./module.json')

export default {
  metadata: moduleJson,

  register(core) {
    // Escuta instalação de outros módulos e loga
    if (core?.events?.on) {
      core.events.on('core:module:installed', ({ moduleId }) => {
        console.log(`[example] Novo módulo instalado: ${moduleId}`)
      })
    }

    // Registra permissão própria
    if (core?.permissions?.register) {
      core.permissions.register('example:view', 'example')
    }
  },

  async onInstall() {
    console.log('[example] Módulo de exemplo instalado com sucesso.')
  },

  async onUninstall() {
    console.log('[example] Módulo de exemplo desinstalado.')
  },

  async onEnable() {
    console.log('[example] Módulo de exemplo ativado.')
  },

  async onDisable() {
    console.log('[example] Módulo de exemplo desativado.')
  },
}
