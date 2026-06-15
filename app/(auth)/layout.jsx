import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function AuthLayout({ children }) {
  const session = await auth()
  if (session) redirect('/dashboard')

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-[#e4e4e8] px-4">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-2.5">
            <svg width="32" height="32" viewBox="0 0 80 80" fill="none" aria-hidden="true">
              <rect width="80" height="80" rx="18" fill="url(#auth-bg)" />
              <line x1="40" y1="14" x2="22" y2="63" stroke="url(#auth-k)" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="40" y1="14" x2="58" y2="63" stroke="url(#auth-k)" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="27" y1="44" x2="53" y2="44" stroke="url(#auth-k)" strokeWidth="4.5" strokeLinecap="round" />
              <defs>
                <linearGradient id="auth-bg" x1="0" y1="0" x2="80" y2="80">
                  <stop stopColor="#1e1b4b" /><stop offset="1" stopColor="#2e1065" />
                </linearGradient>
                <linearGradient id="auth-k" x1="22" y1="14" x2="58" y2="63" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#818cf8" /><stop offset="1" stopColor="#c084fc" />
                </linearGradient>
              </defs>
            </svg>
            <span className="font-black text-white text-lg tracking-tight">Arcvex</span>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}
