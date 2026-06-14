import { auth } from '@/lib/auth'
import { connectDB } from '@/lib/db'
import { isAdmin } from '@/lib/api-helpers'

export const metadata = { title: 'Dashboard — Arcvex' }

async function getStats() {
  await connectDB()
  const [{ default: User }, { default: Role }, { default: Module }] = await Promise.all([
    import('@/models/User'),
    import('@/models/Role'),
    import('@/models/Module'),
  ])

  const [totalUsers, activeUsers, totalRoles, totalModules, enabledModules] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    Role.countDocuments(),
    Module.countDocuments(),
    Module.countDocuments({ enabled: true }),
  ])

  return { totalUsers, activeUsers, totalRoles, totalModules, enabledModules }
}

async function getRecentLogs() {
  await connectDB()
  const { default: ModuleLog } = await import('@/models/ModuleLog')
  return ModuleLog.find()
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('performedBy', 'name')
    .lean()
}

const ACTION_LABEL = {
  install: 'instalou',
  uninstall: 'desinstalou',
  enable: 'ativou',
  disable: 'desativou',
  update: 'atualizou',
  config_change: 'configurou',
}

const ACTION_COLOR = {
  install: 'text-green-400',
  uninstall: 'text-red-400',
  enable: 'text-blue-400',
  disable: 'text-zinc-500',
  update: 'text-amber-400',
  config_change: 'text-indigo-400',
}

export default async function DashboardPage() {
  const session = await auth()
  const admin = isAdmin(session)

  const [stats, logs] = await Promise.all([
    getStats(),
    admin ? getRecentLogs() : Promise.resolve([]),
  ])

  const greeting = getGreeting()

  return (
    <div className="p-8 max-w-5xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">
          {greeting}, {session?.user?.name?.split(' ')[0] ?? 'usuário'}
        </h1>
        <p className="text-zinc-500 text-sm">
          {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Usuários ativos"
          value={stats.activeUsers}
          sub={stats.totalUsers !== stats.activeUsers ? `${stats.totalUsers} total` : null}
          color="indigo"
        />
        <StatCard
          label="Roles"
          value={stats.totalRoles}
          sub="no sistema"
          color="purple"
        />
        <StatCard
          label="Módulos ativos"
          value={stats.enabledModules}
          sub={stats.totalModules > 0 ? `${stats.totalModules} instalados` : 'nenhum instalado'}
          color="green"
        />
        <StatCard
          label="Fase atual"
          value="2"
          sub="Motor de módulos"
          color="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Atividade recente */}
        {admin && (
          <div className="bg-[#111113] border border-white/5 rounded-2xl p-5">
            <h2 className="text-white font-semibold text-sm mb-4">Atividade recente</h2>
            {logs.length === 0 ? (
              <p className="text-zinc-600 text-sm">Nenhuma atividade registrada.</p>
            ) : (
              <ul className="space-y-3">
                {logs.map(log => (
                  <li key={log._id.toString()} className="flex items-start gap-3">
                    <span className={`text-xs mt-0.5 font-mono font-medium ${ACTION_COLOR[log.action] ?? 'text-zinc-400'}`}>
                      {log.action}
                    </span>
                    <div className="min-w-0">
                      <p className="text-zinc-300 text-xs">
                        <span className="text-white font-medium">{log.performedBy?.name ?? 'Sistema'}</span>
                        {' '}{ACTION_LABEL[log.action] ?? log.action}{' o módulo '}
                        <span className="font-mono text-indigo-300">{log.moduleId}</span>
                        {log.toVersion ? ` v${log.toVersion}` : ''}
                      </p>
                      <p className="text-zinc-600 text-[10px] mt-0.5">
                        {formatRelative(log.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Status do sistema */}
        <div className="bg-[#111113] border border-white/5 rounded-2xl p-5">
          <h2 className="text-white font-semibold text-sm mb-4">Status do sistema</h2>
          <ul className="space-y-2.5">
            <StatusItem done label="Autenticação (NextAuth v5 + JWT)" />
            <StatusItem done label="Gestão de usuários e roles (RBAC)" />
            <StatusItem done label="Rate limiting e segurança" />
            <StatusItem done label="EventBus e motor de módulos" />
            <StatusItem done label="API de módulos (install, toggle, logs)" />
            <StatusItem label="Marketplace e installer (Fase 3)" />
            <StatusItem label="Sidebar dinâmica (Fase 3)" />
            <StatusItem label="Email delivery (Fase 3)" />
          </ul>
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, color }) {
  const colors = {
    indigo: 'text-indigo-400',
    purple: 'text-purple-400',
    green: 'text-green-400',
    amber: 'text-amber-400',
  }
  return (
    <div className="bg-[#111113] border border-white/5 rounded-2xl p-5">
      <p className="text-zinc-500 text-xs mb-3">{label}</p>
      <p className={`text-3xl font-black mb-1 ${colors[color] ?? 'text-white'}`}>{value}</p>
      {sub && <p className="text-zinc-600 text-[10px]">{sub}</p>}
    </div>
  )
}

function StatusItem({ done = false, label }) {
  return (
    <li className="flex items-center gap-2.5 text-sm">
      {done
        ? <span className="text-green-400 text-xs">✓</span>
        : <span className="w-2 h-2 rounded-full border border-zinc-700 shrink-0" />
      }
      <span className={done ? 'text-zinc-400' : 'text-zinc-600'}>{label}</span>
    </li>
  )
}

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

function formatRelative(date) {
  if (!date) return ''
  const diff = Date.now() - new Date(date).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'agora mesmo'
  if (min < 60) return `${min}min atrás`
  const h = Math.floor(min / 60)
  if (h < 24) return `${h}h atrás`
  const d = Math.floor(h / 24)
  return `${d}d atrás`
}
