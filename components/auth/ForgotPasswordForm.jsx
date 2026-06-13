'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)

    await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })

    setLoading(false)
    setSent(true)
  }

  if (sent) {
    return (
      <div className="bg-green-900/20 border border-green-500/30 rounded-2xl p-5 text-center">
        <p className="text-green-400 font-medium mb-1">Verifique seu email</p>
        <p className="text-zinc-500 text-sm">
          Se o endereço existir em nossa base, você receberá um link em breve.
        </p>
        <Link href="/login" className="block mt-4 text-indigo-400 text-sm hover:text-indigo-300">
          ← Voltar ao login
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="w-full bg-[#18181b] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="voce@empresa.com"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors"
      >
        {loading ? 'Enviando...' : 'Enviar link de recuperação'}
      </button>

      <p className="text-center text-xs text-zinc-600">
        <Link href="/login" className="text-indigo-400 hover:text-indigo-300">
          ← Voltar ao login
        </Link>
      </p>
    </form>
  )
}
