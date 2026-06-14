'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function ModulesPage() {
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toggling, setToggling] = useState(null)
  const [removing, setRemoving] = useState(null)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/modules')
      .then(r => r.json())
      .then(data => {
        if (data.success) setModules(data.data)
        else setError(data.error?.message ?? 'Erro ao carregar módulos')
      })
      .catch(() => setError('Erro de conexão'))
      .finally(() => setLoading(false))
  }, [])

  async function toggle(mod) {
    setToggling(mod.id)
    const res = await fetch(`/api/modules/${mod.id}/toggle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !mod.enabled }),
    })
    const data = await res.json()
    if (data.success) {
      setModules(prev => prev.map(m => m.id === mod.id ? { ...m, enabled: !m.enabled } : m))
    }
    setToggling(null)
  }

  async function uninstall(mod) {
    if (!confirm(`Desinstalar o módulo "${mod.name}"?`)) return
    setRemoving(mod.id)
    const res = await fetch(`/api/modules/${mod.id}`, { method: 'DELETE' })
    const data = await res.json()
    if (data.success) {
      setModules(prev => prev.filter(m => m.id !== mod.id))
    } else {
      alert(data.error?.message ?? 'Erro ao desinstalar')
    }
    setRemoving(null)
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Módulos</h1>
          <p className="text-zinc-500 text-sm mt-0.5">Gerencie os módulos instalados</p>
        </div>
        {!loading && (
          <span className="text-zinc-500 text-sm">{modules.length} instalado(s)</span>
        )}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-zinc-500 text-sm">
          <span className="animate-spin">⟳</span> Carregando...
        </div>
      )}

      {error && (
        <div className="bg-red-900/20 border border-red-500/20 text-red-400 text-sm rounded-xl p-4">
          {error}
        </div>
      )}

      {!loading && !error && modules.length === 0 && (
        <div className="bg-[#111113] border border-white/5 rounded-2xl p-10 text-center">
          <p className="text-zinc-400 text-sm mb-1">Nenhum módulo instalado</p>
          <p className="text-zinc-600 text-xs">
            Use a API <code className="text-indigo-400">POST /api/modules</code> para instalar módulos.
            O Marketplace estará disponível na Fase 3.
          </p>
        </div>
      )}

      {modules.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {modules.map(mod => (
            <div
              key={mod.id}
              className={`bg-[#111113] border rounded-2xl p-5 transition-colors ${
                mod.enabled ? 'border-white/5' : 'border-white/[0.03] opacity-60'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  {mod.icon
                    ? <img src={mod.icon} alt="" className="w-8 h-8 rounded-lg" />
                    : (
                      <div className="w-8 h-8 rounded-lg bg-indigo-900/40 flex items-center justify-center text-indigo-400 text-xs font-bold">
                        {mod.name?.[0]?.toUpperCase()}
                      </div>
                    )
                  }
                  <div>
                    <p className="text-white font-semibold text-sm">{mod.name}</p>
                    <p className="text-zinc-600 text-[10px] font-mono">
                      {mod.id} · v{mod.version}
                    </p>
                  </div>
                </div>
                <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                  mod.enabled
                    ? 'bg-green-900/40 text-green-400'
                    : 'bg-zinc-800 text-zinc-500'
                }`}>
                  {mod.enabled ? 'ativo' : 'inativo'}
                </span>
              </div>

              {mod.description && (
                <p className="text-zinc-500 text-xs mb-3">{mod.description}</p>
              )}

              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/5 text-[10px]">
                <span className="text-zinc-600">{mod.author}</span>
                {mod.category && (
                  <span className="bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">{mod.category}</span>
                )}
                <div className="flex-1" />
                <button
                  onClick={() => toggle(mod)}
                  disabled={toggling === mod.id}
                  className="px-2.5 py-1 rounded-lg bg-white/5 text-zinc-300 hover:bg-white/10 transition-colors disabled:opacity-40"
                >
                  {toggling === mod.id ? '...' : mod.enabled ? 'Desativar' : 'Ativar'}
                </button>
                <button
                  onClick={() => uninstall(mod)}
                  disabled={removing === mod.id}
                  className="px-2.5 py-1 rounded-lg bg-red-900/20 text-red-400 hover:bg-red-900/40 transition-colors disabled:opacity-40"
                >
                  {removing === mod.id ? '...' : 'Remover'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
