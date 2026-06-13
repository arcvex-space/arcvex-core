import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { connectDB } from '@/lib/db'
import { isAdmin } from '@/lib/api-helpers'

export const metadata = { title: 'Roles — Arcvex' }

async function getRoles() {
  await connectDB()
  const { default: Role } = await import('@/models/Role')
  return Role.find().lean()
}

export default async function RolesPage() {
  const session = await auth()
  if (!isAdmin(session)) redirect('/dashboard')

  const roles = await getRoles()

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Roles</h1>
        <span className="text-zinc-500 text-sm">{roles.length} role(s)</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {roles.map(role => (
          <div key={role._id} className="bg-[#111113] border border-white/5 rounded-2xl p-5">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-white font-semibold">{role.name}</p>
                <p className="text-zinc-500 text-xs mt-0.5">{role.description || '—'}</p>
              </div>
              {role.isSystem && (
                <span className="text-[9px] bg-amber-900/40 text-amber-400 px-1.5 py-0.5 rounded font-medium">
                  Sistema
                </span>
              )}
            </div>

            <div className="mt-3">
              <p className="text-zinc-600 text-[10px] uppercase tracking-wider font-semibold mb-1.5">
                Permissões
              </p>
              {role.permissions?.length === 0 && (
                <p className="text-zinc-600 text-xs">Nenhuma permissão</p>
              )}
              {role.permissions?.includes('*') ? (
                <span className="text-[10px] bg-purple-900/40 text-purple-400 px-1.5 py-0.5 rounded">
                  Acesso total (*)
                </span>
              ) : (
                <div className="flex flex-wrap gap-1">
                  {role.permissions?.map(p => (
                    <span key={p} className="text-[10px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded font-mono">
                      {p}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
