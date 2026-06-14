'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

export default function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const callbackUrl = params.get('callbackUrl') || '/dashboard'

  const reset = params.get('reset')
  const invited = params.get('invited')

  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const res = await signIn('credentials', {
      email: form.email,
      password: form.password,
      redirect: false,
    })

    setLoading(false)

    if (res?.error === 'RATE_LIMITED') {
      setError('Muitas tentativas. Aguarde alguns minutos.')
      return
    }

    if (res?.error || !res?.ok) {
      setError('Email ou senha incorretos.')
      return
    }

    router.push(callbackUrl)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {reset && (
        <div className="bg-green-900/20 border border-green-500/30 rounded-xl px-3.5 py-2.5 text-green-400 text-sm">
          Senha redefinida com sucesso. Faça login.
        </div>
      )}
      {invited && (
        <div className="bg-green-900/20 border border-green-500/30 rounded-xl px-3.5 py-2.5 text-green-400 text-sm">
          Conta ativada com sucesso. Faça login.
        </div>
      )}
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
        <input
          type="email"
          required
          value={form.email}
          onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
          className="w-full bg-[#18181b] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="voce@empresa.com"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-medium text-zinc-400">Senha</label>
          <Link href="/forgot-password" className="text-xs text-indigo-400 hover:text-indigo-300">
            Esqueceu?
          </Link>
        </div>
        <input
          type="password"
          required
          value={form.password}
          onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
          className="w-full bg-[#18181b] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="••••••••"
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
        {loading ? 'Entrando...' : 'Entrar'}
      </button>

      <p className="text-center text-xs text-zinc-600">
        Não tem conta?{' '}
        <Link href="/register" className="text-indigo-400 hover:text-indigo-300">
          Criar conta
        </Link>
      </p>
    </form>
  )
}
