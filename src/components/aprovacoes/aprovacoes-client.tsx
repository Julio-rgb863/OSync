'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  Sparkles,
  Plus,
  CheckSquare,
  FileText,
  DollarSign,
  Calendar,
  ShoppingCart,
  Loader2,
  X,
} from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'

export interface EtapaItem {
  id: string
  ordem: number
  nome: string
  roleResponsavel: string
  status: string
  decisorNome: string | null
  comentario: string | null
  decididoEm: string | null
}

export interface AprovacaoItem {
  id: string
  titulo: string
  descricao: string | null
  tipo: string
  entidadeId: string | null
  valor: number
  status: string
  prioridade: string
  solicitanteNome: string | null
  aprovadorNome: string | null
  recomendacaoIA: string | null
  scoreRiscoIA: number
  etapaAtual: number
  totalEtapas: number
  justificativa: string | null
  dataDecisao: string | null
  createdAt: string
  etapas: EtapaItem[]
}

interface AprovacoesClientProps {
  aprovacoesIniciais: AprovacaoItem[]
  userRole: string
  podeDecidir: boolean
}

const TIPO_CONFIG: Record<string, { label: string; icon: React.ElementType; badge: string }> = {
  COMPRA: { label: 'Compra', icon: ShoppingCart, badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800' },
  PAGAMENTO: { label: 'Pagamento', icon: DollarSign, badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' },
  FERIAS: { label: 'Férias', icon: Calendar, badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' },
  CONTRATO: { label: 'Contrato', icon: FileText, badge: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' },
}

const STATUS_BADGE: Record<string, string> = {
  PENDENTE: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  EM_ANALISE: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800',
  APROVADO: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  REJEITADO: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
}

const PRIORIDADE_BADGE: Record<string, string> = {
  BAIXA: 'text-slate-500 bg-slate-100 dark:bg-slate-800',
  MEDIA: 'text-blue-600 bg-blue-50 dark:bg-blue-950/40',
  ALTA: 'text-amber-700 bg-amber-50 dark:bg-amber-950/40',
  CRITICA: 'text-rose-700 bg-rose-50 dark:bg-rose-950/40',
}

export function AprovacoesClient({
  aprovacoesIniciais,
  userRole,
  podeDecidir,
}: AprovacoesClientProps) {
  const [aprovacoes, setAprovacoes] = useState<AprovacaoItem[]>(aprovacoesIniciais)
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS')
  const [filtroTipo, setFiltroTipo] = useState<string>('TODOS')
  const [modalAberto, setModalAberto] = useState(false)
  const [decidindoId, setDecidindoId] = useState<string | null>(null)
  const [justificativaInput, setJustificativaInput] = useState<Record<string, string>>({})
  const [erro, setErro] = useState<string | null>(null)

  // Form nova solicitação
  const [titulo, setTitulo] = useState('')
  const [descricao, setDescricao] = useState('')
  const [tipo, setTipo] = useState('COMPRA')
  const [valor, setValor] = useState('')
  const [prioridade, setPrioridade] = useState('MEDIA')
  const [salvando, setSalvando] = useState(false)

  const filtradas = useMemo(() => {
    return aprovacoes.filter((a) => {
      const matchStatus =
        filtroStatus === 'TODOS'
          ? true
          : filtroStatus === 'PENDENTES'
          ? a.status === 'PENDENTE' || a.status === 'EM_ANALISE'
          : a.status === filtroStatus
      const matchTipo = filtroTipo === 'TODOS' ? true : a.tipo === filtroTipo
      return matchStatus && matchTipo
    })
  }, [aprovacoes, filtroStatus, filtroTipo])

  const metricas = useMemo(() => {
    const pendentes = aprovacoes.filter((a) => a.status === 'PENDENTE' || a.status === 'EM_ANALISE')
    const aprovadas = aprovacoes.filter((a) => a.status === 'APROVADO')
    const valorPendente = pendentes.reduce((acc, a) => acc + a.valor, 0)
    const scoreMedio =
      pendentes.length > 0
        ? Math.round(pendentes.reduce((acc, a) => acc + a.scoreRiscoIA, 0) / pendentes.length)
        : 0
    return {
      pendentes: pendentes.length,
      aprovadas: aprovadas.length,
      valorPendente,
      scoreMedio,
    }
  }, [aprovacoes])

  async function handleCriar(e: React.FormEvent) {
    e.preventDefault()
    if (!titulo.trim()) return
    setSalvando(true)
    setErro(null)

    try {
      const res = await fetch('/api/aprovacoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          titulo: titulo.trim(),
          descricao: descricao.trim(),
          tipo,
          valor: Number(valor) || 0,
          prioridade,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Erro ao criar solicitação')
      }

      const criada: AprovacaoItem = await res.json()
      setAprovacoes((prev) => [criada, ...prev])
      setTitulo('')
      setDescricao('')
      setValor('')
      setTipo('COMPRA')
      setPrioridade('MEDIA')
      setModalAberto(false)
    } catch (err: any) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  async function handleDecisao(id: string, acao: 'APROVAR' | 'REJEITAR') {
    setDecidindoId(id)
    setErro(null)

    try {
      const res = await fetch(`/api/aprovacoes/${id}/acao`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          acao,
          justificativa: justificativaInput[id] || '',
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao registrar decisão')
      }

      setAprovacoes((prev) => prev.map((item) => (item.id === id ? data : item)))
    } catch (err: any) {
      setErro(err.message)
    } finally {
      setDecidindoId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-primary" />
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Motor de Aprovações
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Workflow de alçadas para compras, pagamentos, férias e contratos com análise de risco por IA.
          </p>
        </div>

        <button
          onClick={() => setModalAberto(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors shadow-sm cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Nova Solicitação
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Aprovações Pendentes</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-foreground">
            {metricas.pendentes}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Aguardando decisão na fila</p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Valor em Análise</span>
            <DollarSign className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-foreground">
            {formatCurrency(metricas.valorPendente)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Impacto financeiro pendente</p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Concluídas / Aprovadas</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-foreground">
            {metricas.aprovadas}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Processos liberados com auditoria</p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Risco Médio (IA)</span>
            <ShieldAlert className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-foreground">
            {metricas.scoreMedio}
            <span className="text-xs font-normal text-muted-foreground"> / 100</span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Índice de exposição financeira</p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded-md p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'TODOS', label: 'Todas' },
            { id: 'PENDENTES', label: 'Pendentes' },
            { id: 'APROVADO', label: 'Aprovadas' },
            { id: 'REJEITADO', label: 'Rejeitadas' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFiltroStatus(tab.id)}
              className={cn(
                'px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer',
                filtroStatus === tab.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-muted-foreground">Categoria:</span>
          <select
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
            className="text-xs bg-background border border-border rounded-md px-2.5 py-1 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="TODOS">Todos os tipos</option>
            <option value="COMPRA">Compras</option>
            <option value="PAGAMENTO">Pagamentos</option>
            <option value="FERIAS">Férias</option>
            <option value="CONTRATO">Contratos</option>
          </select>
        </div>
      </div>

      {erro && (
        <div className="rounded-md border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-900 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          {erro}
        </div>
      )}

      {/* Lista de Aprovações */}
      <div className="space-y-3">
        {filtradas.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-card p-10 text-center">
            <CheckSquare className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-sm font-medium text-foreground">Nenhuma solicitação encontrada</p>
            <p className="text-xs text-muted-foreground mt-1">
              Crie uma nova solicitação de aprovação ou ajuste os filtros acima.
            </p>
          </div>
        ) : (
          filtradas.map((item) => {
            const tipoCfg = TIPO_CONFIG[item.tipo] || TIPO_CONFIG.COMPRA
            const TipoIcon = tipoCfg.icon
            const emAberto = item.status === 'PENDENTE' || item.status === 'EM_ANALISE'
            const etapaAtualObj = item.etapas.find((e) => e.ordem === item.etapaAtual)
            const usuarioPodeDecidirEtapa =
              podeDecidir &&
              emAberto &&
              (etapaAtualObj?.roleResponsavel !== 'ADMIN' || userRole === 'ADMIN')

            const riscoColor =
              item.scoreRiscoIA <= 30
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                : item.scoreRiscoIA <= 60
                ? 'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                : 'text-rose-700 bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15 }}
                className="rounded-md border border-border bg-card p-4 space-y-3"
              >
                {/* Top row */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium border',
                          tipoCfg.badge
                        )}
                      >
                        <TipoIcon className="w-3 h-3" />
                        {tipoCfg.label}
                      </span>

                      <span
                        className={cn(
                          'inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border',
                          STATUS_BADGE[item.status] || STATUS_BADGE.PENDENTE
                        )}
                      >
                        {item.status.replace('_', ' ')}
                      </span>

                      <span
                        className={cn(
                          'inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase',
                          PRIORIDADE_BADGE[item.prioridade] || PRIORIDADE_BADGE.MEDIA
                        )}
                      >
                        {item.prioridade}
                      </span>
                    </div>

                    <h3 className="text-sm font-semibold text-foreground">{item.titulo}</h3>
                    {item.descricao && (
                      <p className="text-xs text-muted-foreground">{item.descricao}</p>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      Solicitante: <span className="text-foreground font-medium">{item.solicitanteNome || 'Sistema'}</span>
                      {' · '}
                      Criado em {new Date(item.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>

                  <div className="text-left md:text-right flex-shrink-0">
                    <div className="text-lg font-semibold tabular-nums text-foreground">
                      {item.valor > 0 ? formatCurrency(item.valor) : 'Sem custo direto'}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Etapa {item.etapaAtual} de {item.totalEtapas}
                    </div>
                  </div>
                </div>

                {/* Etapas Stepper */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {item.etapas.map((etapa) => (
                    <div
                      key={etapa.id}
                      className={cn(
                        'flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px]',
                        etapa.status === 'APROVADO'
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-700 dark:bg-emerald-950/30 dark:border-emerald-800 dark:text-emerald-300'
                          : etapa.status === 'REJEITADO'
                          ? 'bg-rose-50/70 border-rose-200 text-rose-700 dark:bg-rose-950/30 dark:border-rose-800 dark:text-rose-300'
                          : etapa.ordem === item.etapaAtual && emAberto
                          ? 'bg-blue-50/70 border-blue-200 text-blue-700 font-medium dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-300'
                          : 'bg-muted/40 border-border text-muted-foreground'
                      )}
                    >
                      <span className="font-mono text-[10px]">#{etapa.ordem}</span>
                      <span>{etapa.nome}</span>
                      <span className="text-[10px] opacity-75">({etapa.roleResponsavel})</span>
                    </div>
                  ))}
                </div>

                {/* Parecer da IA Analítica */}
                {item.recomendacaoIA && (
                  <div className="flex items-start justify-between gap-3 rounded-md bg-muted/40 border border-border p-2.5">
                    <div className="flex items-start gap-2 text-xs text-muted-foreground">
                      <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-foreground">Análise OSync IA: </span>
                        {item.recomendacaoIA}
                      </div>
                    </div>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded border text-[10px] font-semibold tabular-nums flex-shrink-0',
                        riscoColor
                      )}
                    >
                      Risco {item.scoreRiscoIA}/100
                    </span>
                  </div>
                )}

                {/* Ações de decisão */}
                {usuarioPodeDecidirEtapa && (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2 border-t border-border">
                    <input
                      type="text"
                      placeholder="Parecer ou justificativa (opcional)..."
                      value={justificativaInput[item.id] || ''}
                      onChange={(e) =>
                        setJustificativaInput((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      className="flex-1 text-xs bg-background border border-border rounded-md px-2.5 py-1.5 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        disabled={decidindoId === item.id}
                        onClick={() => handleDecisao(item.id, 'REJEITAR')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Rejeitar
                      </button>
                      <button
                        disabled={decidindoId === item.id}
                        onClick={() => handleDecisao(item.id, 'APROVAR')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {decidindoId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        Aprovar Etapa
                      </button>
                    </div>
                  </div>
                )}

                {!emAberto && item.justificativa && (
                  <div className="text-[11px] text-muted-foreground pt-1 border-t border-border">
                    <span className="font-medium text-foreground">Justificativa final:</span>{' '}
                    {item.justificativa} ({item.aprovadorNome})
                  </div>
                )}
              </motion.div>
            )
          })
        )}
      </div>

      {/* Modal Nova Solicitação */}
      <AnimatePresence>
        {modalAberto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="w-full max-w-md rounded-md border border-border bg-card shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h2 className="text-sm font-semibold text-foreground">Nova Solicitação de Aprovação</h2>
                <button
                  onClick={() => setModalAberto(false)}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCriar} className="p-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Título *</label>
                  <input
                    type="text"
                    required
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    placeholder="Ex: Compra de 10 SSDs NVMe para estoque"
                    className="w-full text-xs bg-background border border-border rounded-md px-3 py-2 text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Categoria</label>
                    <select
                      value={tipo}
                      onChange={(e) => setTipo(e.target.value)}
                      className="w-full text-xs bg-background border border-border rounded-md px-3 py-2 text-foreground"
                    >
                      <option value="COMPRA">Compra</option>
                      <option value="PAGAMENTO">Pagamento</option>
                      <option value="FERIAS">Férias</option>
                      <option value="CONTRATO">Contrato</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">Prioridade</label>
                    <select
                      value={prioridade}
                      onChange={(e) => setPrioridade(e.target.value)}
                      className="w-full text-xs bg-background border border-border rounded-md px-3 py-2 text-foreground"
                    >
                      <option value="BAIXA">Baixa</option>
                      <option value="MEDIA">Média</option>
                      <option value="ALTA">Alta</option>
                      <option value="CRITICA">Crítica</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    Valor (R$) <span className="text-muted-foreground font-normal">(acima de R$ 5.000 ativa 2 etapas)</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    placeholder="0.00"
                    className="w-full text-xs bg-background border border-border rounded-md px-3 py-2 text-foreground"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">Descrição / Motivo</label>
                  <textarea
                    rows={3}
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Detalhes para apoiar a decisão e análise da IA..."
                    className="w-full text-xs bg-background border border-border rounded-md px-3 py-2 text-foreground"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setModalAberto(false)}
                    className="px-3 py-1.5 rounded-md border border-border text-xs font-medium text-foreground hover:bg-muted cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvando}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 cursor-pointer disabled:opacity-50"
                  >
                    {salvando && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Enviar para Aprovação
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
