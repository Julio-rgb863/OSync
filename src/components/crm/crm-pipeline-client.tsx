'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  TrendingUp, Plus, DollarSign, Filter, ChevronRight,
  CheckCircle2, XCircle, Clock, Users, Building, AlertCircle,
  MoreVertical, ArrowRight,
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

export interface OportunidadeItem {
  id: string
  titulo: string
  clienteId?: string | null
  leadId?: string | null
  estagio: string
  valor: number
  probabilidade: number
  previsaoFechamento?: string | null
  motivoPerda?: string | null
  cliente?: { id: string; nome: string } | null
  lead?: { id: string; nome: string } | null
}

export interface CRMResumo {
  totalPipeline: number
  totalPonderado: number
  ativas: number
  ganhas: number
  taxaConversao: string
}

interface Props {
  oportunidadesIniciais: OportunidadeItem[]
  resumoInicial: CRMResumo
  clientes: { id: string; nome: string }[]
}

const ESTAGIOS = [
  { id: 'PROSPECCAO', label: '1. Prospecção', color: 'border-blue-500/30 bg-blue-500/5 text-blue-600 dark:text-blue-400' },
  { id: 'QUALIFICACAO', label: '2. Qualificação', color: 'border-purple-500/30 bg-purple-500/5 text-purple-600 dark:text-purple-400' },
  { id: 'PROPOSTA', label: '3. Proposta', color: 'border-amber-500/30 bg-amber-500/5 text-amber-600 dark:text-amber-400' },
  { id: 'NEGOCIACAO', label: '4. Negociação', color: 'border-orange-500/30 bg-orange-500/5 text-orange-600 dark:text-orange-400' },
  { id: 'GANHO', label: '5. Fechado / Ganho', color: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400' },
]

export function CRMPipelineClient({
  oportunidadesIniciais,
  resumoInicial,
  clientes,
}: Props) {
  const [oportunidades, setOportunidades] = useState<OportunidadeItem[]>(oportunidadesIniciais)
  const [resumo, setResumo] = useState<CRMResumo>(resumoInicial)
  const [modalNovo, setModalNovo] = useState(false)
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')

  // Form states
  const [titulo, setTitulo] = useState('')
  const [clienteId, setClienteId] = useState(clientes[0]?.id || '')
  const [valor, setValor] = useState<number | ''>('')
  const [estagio, setEstagio] = useState('PROSPECCAO')
  const [probabilidade, setProbabilidade] = useState<number>(50)
  const [previsaoFechamento, setPrevisaoFechamento] = useState(
    new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]
  )

  function recalcularResumo(lista: OportunidadeItem[]): CRMResumo {
    const totalPipeline = lista
      .filter((o) => o.estagio !== 'PERDIDO')
      .reduce((acc, o) => acc + o.valor, 0)

    const totalPonderado = lista
      .filter((o) => o.estagio !== 'PERDIDO' && o.estagio !== 'GANHO')
      .reduce((acc, o) => acc + (o.valor * o.probabilidade) / 100, 0)

    const ganhas = lista.filter((o) => o.estagio === 'GANHO').length
    const finalizadas = lista.filter((o) => o.estagio === 'GANHO' || o.estagio === 'PERDIDO').length
    const taxaConversao = finalizadas > 0 ? `${((ganhas / finalizadas) * 100).toFixed(1)}%` : '100%'

    return {
      totalPipeline,
      totalPonderado,
      ativas: lista.filter((o) => o.estagio !== 'GANHO' && o.estagio !== 'PERDIDO').length,
      ganhas,
      taxaConversao,
    }
  }

  async function handleMudarEstagio(id: string, novoEstagio: string) {
    try {
      const res = await fetch(`/api/crm/oportunidades/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estagio: novoEstagio }),
      })

      if (res.ok) {
        const atualizada = await res.json()
        const novaLista = oportunidades.map((o) => (o.id === id ? { ...o, ...atualizada } : o))
        setOportunidades(novaLista)
        setResumo(recalcularResumo(novaLista))
      }
    } catch (e) {
      console.error(e)
    }
  }

  async function handleCriarOportunidade(e: React.FormEvent) {
    e.preventDefault()
    if (!titulo.trim() || !valor || Number(valor) <= 0) {
      setErro('Informe o título e um valor válido.')
      return
    }

    setLoading(true)
    setErro('')

    try {
      const res = await fetch('/api/crm/oportunidades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: titulo.trim(),
          clienteId: clienteId || null,
          valor: Number(valor),
          estagio,
          probabilidade: Number(probabilidade),
          previsaoFechamento: previsaoFechamento ? new Date(previsaoFechamento).toISOString() : null,
        }),
      })

      if (!res.ok) throw new Error('Falha ao criar oportunidade')

      const nova = await res.json()
      const novaLista = [nova, ...oportunidades]
      setOportunidades(novaLista)
      setResumo(recalcularResumo(novaLista))
      setModalNovo(false)
      setTitulo('')
      setValor('')
    } catch (err: any) {
      setErro(err.message || 'Erro inesperado')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-primary/10 text-primary border border-primary/20">
              Módulo ERP
            </span>
            <span className="text-xs text-muted-foreground font-mono">Comercial & Vendas</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground mt-1">
            Funil de Vendas Corporativo (Kanban Pipeline)
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Gestão de oportunidades, previsão de fechamento, probabilidade e ciclo comercial.
          </p>
        </div>

        <button
          onClick={() => setModalNovo(true)}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-primary rounded-md hover:bg-primary/90 transition-colors shadow-subtle flex-shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Nova Oportunidade
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-lg border border-border bg-card shadow-subtle space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Pipeline Total</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-foreground font-mono">
            {formatCurrency(resumo.totalPipeline)}
          </div>
          <p className="text-[11px] text-muted-foreground">Valor bruto em negociação</p>
        </div>

        <div className="p-4 rounded-lg border border-border bg-card shadow-subtle space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Valor Ponderado</span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-foreground font-mono">
            {formatCurrency(resumo.totalPonderado)}
          </div>
          <p className="text-[11px] text-muted-foreground">Previsão ajustada à probabilidade</p>
        </div>

        <div className="p-4 rounded-lg border border-border bg-card shadow-subtle space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Oportunidades Ativas</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-foreground font-mono">
            {resumo.ativas}
          </div>
          <p className="text-[11px] text-muted-foreground">Deals em andamento no funil</p>
        </div>

        <div className="p-4 rounded-lg border border-border bg-card shadow-subtle space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Taxa de Conversão</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-semibold tracking-tight text-foreground font-mono">
            {resumo.taxaConversao}
          </div>
          <p className="text-[11px] text-muted-foreground">{resumo.ganhas} negócios fechados</p>
        </div>
      </div>

      {/* Visual Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 overflow-x-auto pb-4">
        {ESTAGIOS.map((col) => {
          const itensEstagio = oportunidades.filter((o) => o.estagio === col.id)
          const valorColuna = itensEstagio.reduce((acc, o) => acc + o.valor, 0)

          return (
            <div
              key={col.id}
              className="flex flex-col bg-muted/30 border border-border rounded-xl p-3 min-w-[220px]"
            >
              {/* Column Header */}
              <div className="flex items-center justify-between border-b border-border/60 pb-2 mb-2.5">
                <div>
                  <h3 className="text-xs font-semibold text-foreground tracking-tight">
                    {col.label}
                  </h3>
                  <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                    {formatCurrency(valorColuna)}
                  </div>
                </div>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-background border border-border">
                  {itensEstagio.length}
                </span>
              </div>

              {/* Column Cards */}
              <div className="flex-1 space-y-2 overflow-y-auto max-h-[500px]">
                {itensEstagio.length === 0 ? (
                  <div className="py-8 text-center text-muted-foreground/60 text-[11px]">
                    Nenhum deal
                  </div>
                ) : (
                  itensEstagio.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      className="p-3 rounded-lg border border-border bg-card shadow-subtle hover:border-primary/40 transition-all space-y-2 group"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="font-medium text-xs text-foreground tracking-tight">
                          {item.titulo}
                        </div>
                      </div>

                      {item.cliente && (
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Users className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{item.cliente.nome}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1 border-t border-border/40 text-xs">
                        <span className="font-semibold font-mono text-foreground">
                          {formatCurrency(item.valor)}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {item.probabilidade}% prob.
                        </span>
                      </div>

                      {/* Advance Stage Control */}
                      <div className="pt-1 flex items-center justify-between">
                        <select
                          value={item.estagio}
                          onChange={(e) => handleMudarEstagio(item.id, e.target.value)}
                          className="w-full text-[10px] py-1 px-1.5 rounded border border-border bg-muted/40 text-muted-foreground font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                          {ESTAGIOS.map((est) => (
                            <option key={est.id} value={est.id}>
                              Mover para: {est.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Modal Nova Oportunidade */}
      <AnimatePresence>
        {modalNovo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/30">
                <h3 className="text-xs font-semibold text-foreground">Nova Oportunidade no Funil</h3>
                <button
                  onClick={() => setModalNovo(false)}
                  className="text-muted-foreground hover:text-foreground text-xs"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleCriarOportunidade} className="p-5 space-y-4">
                {erro && (
                  <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs">
                    {erro}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Título do Negócio *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Contrato Anual - Manutenção de Servidores"
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Cliente Vinculado
                  </label>
                  <select
                    value={clienteId}
                    onChange={(e) => setClienteId(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="">Sem vínculo inicial (Prospect)</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Valor Previsto (R$) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      placeholder="0,00"
                      value={valor}
                      onChange={(e) => setValor(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full px-3 py-1.5 text-xs rounded-md border border-border bg-background font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Probabilidade (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={probabilidade}
                      onChange={(e) => setProbabilidade(Number(e.target.value))}
                      className="w-full px-3 py-1.5 text-xs rounded-md border border-border bg-background font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Estágio Inicial
                    </label>
                    <select
                      value={estagio}
                      onChange={(e) => setEstagio(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-md border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      {ESTAGIOS.map((est) => (
                        <option key={est.id} value={est.id}>
                          {est.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      Previsão Fechamento
                    </label>
                    <input
                      type="date"
                      value={previsaoFechamento}
                      onChange={(e) => setPrevisaoFechamento(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-md border border-border bg-background font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setModalNovo(false)}
                    className="px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground rounded-md border border-border"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-primary rounded-md hover:bg-primary/90 transition-colors shadow-subtle disabled:opacity-50"
                  >
                    {loading ? 'Salvando...' : 'Adicionar ao Funil'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
