import { auth } from '@/lib/auth'

export const metadata = { title: 'Dashboard — Arcvex' }

export default async function DashboardPage() {
  const session = await auth()

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">
          Olá, {session?.user?.name ?? 'usuário'} 👋
        </h1>
        <p className="text-zinc-500 text-sm">Bem-vindo ao Arcvex Core.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard label="Módulos instalados" value="0" note="Fase 2" />
        <StatCard label="Usuários ativos" value="—" note="Carregando..." />
        <StatCard label="Roles" value="2" note="admin · user" />
      </div>

      <div className="bg-[#111113] border border-white/5 rounded-2xl p-6">
        <h2 className="text-white font-semibold mb-2">Estado atual — Fase 1</h2>
        <ul className="space-y-1 text-sm text-zinc-400">
          <li className="flex items-center gap-2"><span className="text-green-400">✓</span> Autenticação (NextAuth v5 + JWT)</li>
          <li className="flex items-center gap-2"><span className="text-green-400">✓</span> Gestão de usuários e roles</li>
          <li className="flex items-center gap-2"><span className="text-green-400">✓</span> Rate limiting e segurança</li>
          <li className="flex items-center gap-2"><span className="text-zinc-600">○</span> Motor de módulos (Fase 2)</li>
          <li className="flex items-center gap-2"><span className="text-zinc-600">○</span> Marketplace (Fase 3)</li>
        </ul>
      </div>
    </div>
  )
}

function StatCard({ label, value, note }) {
  return (
    <div className="bg-[#111113] border border-white/5 rounded-2xl p-5">
      <p className="text-zinc-500 text-xs mb-2">{label}</p>
      <p className="text-2xl font-bold text-white mb-1">{value}</p>
      <p className="text-zinc-600 text-xs">{note}</p>
    </div>
  )
}
