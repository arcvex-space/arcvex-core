'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSession } from 'next-auth/react'

function CategoryBadge({ category }) {
  const colors = {
    crm:        'bg-blue-500/15 text-blue-400',
    financeiro: 'bg-green-500/15 text-green-400',
    rh:         'bg-purple-500/15 text-purple-400',
    estoque:    'bg-orange-500/15 text-orange-400',
    marketing:  'bg-pink-500/15 text-pink-400',
  }
  const cls = colors[category] ?? 'bg-white/10 text-zinc-400'
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cls}`}>
      {category}
    </span>
  )
}

function ModuleCard({ mod, onInstall, installing }) {
  return (
    <div className="bg-white/5 rounded-xl border border-white/10 p-5 flex flex-col gap-3 hover:border-white/20 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{mod.icon ?? '📦'}</span>
          <div>
            <p className="font-semibold text-white">{mod.name}</p>
            <p className="text-xs text-zinc-500">v{mod.version} · {mod.author}</p>
          </div>
        </div>
        <CategoryBadge category={mod.category} />
      </div>

      <p className="text-sm text-zinc-400 leading-relaxed">{mod.description}</p>

      {mod.tags?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {mod.tags.map(tag => (
            <span key={tag} className="text-xs bg-white/5 text-zinc-500 px-2 py-0.5 rounded">
              #{tag}
            </span>
          ))}
        </div>
      )}

      <div className="pt-1">
        {mod.installed ? (
          <span className="inline-flex items-center gap-1.5 text-sm text-green-400 font-medium">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            Instalado {mod.installedVersion && `(v${mod.installedVersion})`}
          </span>
        ) : (
              <button
            onClick={() => onInstall(mod.id, mod.version)}
            disabled={installing === mod.id}
            className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
          >
            {installing === mod.id ? 'Instalando…' : 'Instalar'}
          </button>
        )}
      </div>
    </div>
  )
}

export default function MarketplacePage() {
  const { update: updateSession } = useSession()
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [installing, setInstalling] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [toast, setToast] = useState(null)

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3500)
  }

  const fetchModules = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (category) params.set('category', category)
      const res = await fetch(`/api/marketplace?${params}`)
      const json = await res.json()
      if (!json.success) throw new Error(json.error?.message ?? 'Erro ao carregar marketplace')
      setModules(json.data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [category])

  useEffect(() => { fetchModules() }, [fetchModules])

  const handleInstall = async (moduleId, version) => {
    setInstalling(moduleId)
    try {
      const res = await fetch('/api/user-modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: moduleId, version }),
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.error?.message ?? 'Falha na instalação')
      // Atualizar JWT para refletir as novas permissões imediatamente
      if (json.data?.grantedPermissions?.length > 0) {
        await updateSession({ grantedPermissions: json.data.grantedPermissions })
      }
      showToast('Módulo instalado com sucesso!')
      fetchModules()
    } catch (e) {
      showToast(e.message, 'error')
    } finally {
      setInstalling(null)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await fetch('/api/marketplace/refresh', { method: 'POST' })
      await fetchModules()
      showToast('Cache atualizado')
    } catch {
      showToast('Erro ao atualizar cache', 'error')
    } finally {
      setRefreshing(false)
    }
  }

  const filtered = search
    ? modules.filter(m =>
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.id.toLowerCase().includes(search.toLowerCase()) ||
        m.tags?.some(t => t.toLowerCase().includes(search.toLowerCase()))
      )
    : modules

  const categories = [...new Set(modules.map(m => m.category).filter(Boolean))]

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium ${
          toast.type === 'error' ? 'bg-red-500/20 text-red-300 border border-red-500/30' : 'bg-green-500/20 text-green-300 border border-green-500/30'
        }`}>
          {toast.msg}
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Marketplace</h1>
          <p className="text-sm text-zinc-500 mt-1">Instale módulos para expandir o Arcvex</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-400 border border-white/10 rounded-lg hover:bg-white/5 hover:text-white disabled:opacity-50 transition-colors"
        >
          <svg className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {refreshing ? 'Atualizando…' : 'Atualizar cache'}
        </button>
      </div>

      <div className="flex gap-3 mb-6">
        <input
          type="text"
          placeholder="Buscar módulos…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
        <select
          value={category}
          onChange={e => setCategory(e.target.value)}
          className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-zinc-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          <option value="">Todas as categorias</option>
          {categories.map(c => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="text-center py-20 text-zinc-600">Carregando marketplace…</div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 text-sm text-red-400">
          {error}
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="text-center py-20 text-zinc-600">
          {search ? 'Nenhum módulo encontrado para esta busca.' : 'Nenhum módulo disponível no marketplace.'}
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(mod => (
            <ModuleCard
              key={mod.id}
              mod={mod}
              onInstall={handleInstall}
              installing={installing}
            />
          ))}
        </div>
      )}
    </div>
  )
}
