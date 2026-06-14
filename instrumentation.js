export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return

  try {
    const { connectDB }         = await import('./lib/db.js')
    const { mountModulePages }  = await import('./core/modules/pages.js')

    await connectDB()

    const { default: Module } = await import('./models/Module.js')
    const modules = await Module.find({ enabled: true }).lean()

    await Promise.all(modules.map(m => mountModulePages(m.id)))

    if (modules.length > 0) {
      console.log(`[arcvex] Páginas montadas: ${modules.map(m => m.id).join(', ')}`)
    }
  } catch (e) {
    console.error('[arcvex] Erro ao montar páginas de módulos:', e.message)
  }
}
