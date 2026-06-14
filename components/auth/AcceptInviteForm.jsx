'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function AcceptInviteForm({ token }) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const res = await fetch('/api/auth/invite/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, password }),
    })

    const data = await res.json()
    setLoading(false)

    if (!data.success) {
      setError(data.error?.message || 'Convite inválido ou expirado.')
      return
    }

    router.push('/login?invited=1')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Crie sua senha</label>
        <input
          type="password"
          required
          value={password}
          onChange={e => setPassword(e.target.value)}
          className="w-full bg-[#18181b] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Mín. 8 chars, maiúscula, número e símbolo"
        />
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/30 rounded-xl px-3.5 py-2.5 text-red-400 text-sm">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
      >
        {loading ? 'Ativando conta...' : 'Ativar conta'}
      </button>

      <p className="text-center text-xs text-zinc-600">
        <Link href="/login" className="text-indigo-400 hover:text-indigo-300">← Voltar ao login</Link>
      </p>
    </form>
  )
}
