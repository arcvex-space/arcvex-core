import { connectDB } from './db.js'

async function seed() {
  await connectDB()
  const { default: Role } = await import('../models/Role.js')

  const roles = [
    {
      name: 'admin',
      description: 'Administrador da plataforma — acesso total',
      isSystem: true,
      permissions: ['*'],
    },
    {
      name: 'user',
      description: 'Usuário padrão — sem permissões iniciais',
      isSystem: true,
      permissions: [],
    },
  ]

  for (const role of roles) {
    await Role.findOneAndUpdate(
      { name: role.name },
      { $setOnInsert: role },
      { upsert: true, new: true }
    )
  }

  console.log('✅ Seeds executados: roles admin e user criadas (se não existiam)')
  process.exit(0)
}

seed().catch(err => {
  console.error('❌ Erro no seed:', err)
  process.exit(1)
})
