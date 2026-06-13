import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { isAdmin } from '@/lib/api-helpers'

export const metadata = { title: 'Configurações — Arcvex' }

export default async function SettingsPage() {
  const session = await auth()
  if (!isAdmin(session)) redirect('/dashboard')

  const items = [
    { href: '/settings/users', label: 'Usuários', desc: 'Gerencie contas e acesso' },
    { href: '/settings/roles', label: 'Roles', desc: 'Permissões e cargos' },
    { href: '/settings/modules', label: 'Módulos', desc: 'Módulos instalados', badge: 'Fase 2' },
  ]

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-white mb-6">Configurações</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className="bg-[#111113] border border-white/5 rounded-2xl p-5 hover:border-indigo-500/30 transition-colors group"
          >
            <div className="flex items-start justify-between mb-2">
              <p className="text-white font-semibold group-hover:text-indigo-300 transition-colors">
                {item.label}
              </p>
              {item.badge && (
                <span className="text-[9px] bg-indigo-900/60 text-indigo-400 px-1.5 py-0.5 rounded font-medium">
                  {item.badge}
                </span>
              )}
            </div>
            <p className="text-zinc-500 text-sm">{item.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
