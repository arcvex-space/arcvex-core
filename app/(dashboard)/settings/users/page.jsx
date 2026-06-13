import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { connectDB } from '@/lib/db'
import { isAdmin } from '@/lib/api-helpers'

export const metadata = { title: 'Usuários — Arcvex' }

async function getUsers() {
  await connectDB()
  const { default: User } = await import('@/models/User')
  return User.find().populate('roles', 'name').lean()
}

export default async function UsersPage() {
  const session = await auth()
  if (!isAdmin(session)) redirect('/dashboard')

  const users = await getUsers()

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Usuários</h1>
        <span className="text-zinc-500 text-sm">{users.length} usuário(s)</span>
      </div>

      <div className="bg-[#111113] border border-white/5 rounded-2xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left px-5 py-3 text-zinc-500 font-medium">Nome</th>
              <th className="text-left px-5 py-3 text-zinc-500 font-medium">Email</th>
              <th className="text-left px-5 py-3 text-zinc-500 font-medium">Roles</th>
              <th className="text-left px-5 py-3 text-zinc-500 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user._id} className="border-b border-white/5 last:border-0 hover:bg-white/2">
                <td className="px-5 py-3 text-white">{user.name}</td>
                <td className="px-5 py-3 text-zinc-400">{user.email}</td>
                <td className="px-5 py-3">
                  <div className="flex flex-wrap gap-1">
                    {user.roles?.map(r => (
                      <span key={r._id} className="text-[10px] bg-indigo-900/40 text-indigo-400 px-1.5 py-0.5 rounded">
                        {r.name}
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                    user.isActive
                      ? 'bg-green-900/40 text-green-400'
                      : 'bg-zinc-800 text-zinc-500'
                  }`}>
                    {user.isActive ? 'Ativo' : 'Inativo'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
