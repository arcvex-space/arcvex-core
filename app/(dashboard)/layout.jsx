import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { signOut } from '@/lib/auth'
import { connectDB } from '@/lib/db'

async function getModuleMenuItems(userId) {
  try {
    await connectDB()
    const [{ default: UserModule }, { default: Module }] = await Promise.all([
      import('@/models/UserModule'),
      import('@/models/Module'),
    ])
    const userModules = await UserModule.find({ userId }).lean()
    const moduleIds   = userModules.map(m => m.moduleId)
    const mods        = await Module.find({ id: { $in: moduleIds } }).lean()
    return mods.map(m => ({
      href: `/${m.id}`,
      label: m.name,
      moduleId: m.id,
    }))
  } catch {
    return []
  }
}

export default async function DashboardLayout({ children }) {
  const session = await auth()
  if (!session) redirect('/login')

  const isAdmin = session.user.roles?.some(
    r => r.name === 'admin' || r.permissions?.includes('*')
  )

  const moduleItems = await getModuleMenuItems(session.user.id)

  return (
    <div className="flex min-h-screen bg-[#09090b]">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-white/5 bg-[#111113] flex flex-col">
        <div className="p-4 border-b border-white/5">
          <Link href="/dashboard" className="flex items-center gap-2">
            <svg width="28" height="28" viewBox="0 0 80 80" fill="none">
              <rect width="80" height="80" rx="18" fill="url(#sb-bg2)" />
              <line x1="40" y1="14" x2="22" y2="63" stroke="url(#sb-k2)" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="40" y1="14" x2="58" y2="63" stroke="url(#sb-k2)" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="27" y1="44" x2="53" y2="44" stroke="url(#sb-k2)" strokeWidth="4.5" strokeLinecap="round" />
              <defs>
                <linearGradient id="sb-bg2" x1="0" y1="0" x2="80" y2="80">
                  <stop stopColor="#1e1b4b" /><stop offset="1" stopColor="#2e1065" />
                </linearGradient>
                <linearGradient id="sb-k2" x1="22" y1="14" x2="58" y2="63" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#818cf8" /><stop offset="1" stopColor="#c084fc" />
                </linearGradient>
              </defs>
            </svg>
            <span className="font-black text-white text-sm">Arcvex</span>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          <NavItem href="/dashboard" label="Dashboard" />
          <NavItem href="/marketplace" label="Marketplace" />
          {isAdmin && (
            <>
              <div className="pt-3 pb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
                Administração
              </div>
              <NavItem href="/settings/users" label="Usuários" />
              <NavItem href="/settings/roles" label="Roles" />
              <NavItem href="/settings/modules" label="Módulos" />
            </>
          )}
          {moduleItems.length > 0 && (
            <>
              <div className="pt-3 pb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-600">
                Módulos
              </div>
              {moduleItems.map(item => (
                <NavItem key={item.moduleId} href={item.href} label={item.label} />
              ))}
            </>
          )}
        </nav>

        <div className="p-3 border-t border-white/5">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
              {session.user.name?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-medium truncate">{session.user.name}</p>
              <p className="text-zinc-500 text-[10px] truncate">{session.user.email}</p>
            </div>
          </div>
          <form action={async () => { 'use server'; await signOut({ redirectTo: '/login' }) }}>
            <button type="submit" className="w-full text-left text-xs text-zinc-500 hover:text-white transition-colors px-2 py-1 rounded">
              Sair
            </button>
          </form>
        </div>
      </aside>

      {/* Content */}
      <main className="flex-1 min-w-0 overflow-auto">
        {children}
      </main>
    </div>
  )
}

function NavItem({ href, label, badge }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between px-2 py-1.5 rounded-lg text-sm text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
    >
      <span>{label}</span>
      {badge && (
        <span className="text-[9px] bg-indigo-900/60 text-indigo-400 px-1.5 py-0.5 rounded font-medium">
          {badge}
        </span>
      )}
    </Link>
  )
}
