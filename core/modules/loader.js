import { connectDB } from '@/lib/db'

export async function loadModules(coreAPI) {
  await connectDB()
  const { default: Module } = await import('@/models/Module')
  const { registerModule } = await import('@/core/modules/registry')
  const { mountModulePages } = await import('@/core/modules/pages')
  const modules = await Module.find({ enabled: true })
  for (const mod of modules) {
    try {
      const imported = await import(`../../modules/${mod.id}/index.js`)
      const moduleExport = imported.default ?? imported
      registerModule(mod.id, moduleExport)
      if (typeof moduleExport.register === 'function') {
        moduleExport.register(coreAPI)
      }
      await mountModulePages(mod.id).catch(e =>
        console.error(`[loader] mount pages ${mod.id}:`, e.message)
      )
    } catch (err) {
      console.error(`[loader] Erro ao carregar módulo ${mod.id}:`, err.message)
    }
  }
}
