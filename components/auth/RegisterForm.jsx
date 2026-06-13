'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function RegisterForm() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()

    if (!data.success) {
      setLoading(false)
      if (data.error?.code === 'RATE_LIMITED') {
        setError('Muitas tentativas. Aguarde antes de tentar novamente.')
      } else {
        setError(data.error?.message || 'Erro ao criar conta.')
      }
      return
    }

    await signIn('credentials', {
      email: form.email,
      password: form.password,
      redirect: false,
    })

    setLoading(false)
    router.push('/dashboard')
    router.refresh()
  }

  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }))

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Nome</label>
        <input
          type="text"
          required
          value={form.name}
          onChange={set('name')}
          className="w-full bg-[#18181b] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Seu nome"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
        <input
          type="email"
          required
          value={form.email}
          onChange={set('email')}
          className="w-full bg-[#18181b] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-sm placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="voce@empresa.com"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Senha</label>
        <input
          type="password"
          required
          value={form.password}
          onChange={set('password')}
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
        {loading ? 'Criando conta...' : 'Criar conta'}
      </button>

      <p className="text-center text-xs text-zinc-600">
        Já tem conta?{' '}
        <Link href="/login" className="text-indigo-400 hover:text-indigo-300">
          Entrar
        </Link>
      </p>
    </form>
  )
}
