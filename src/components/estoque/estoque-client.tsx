'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Warehouse,
  Layers,
  ArrowLeftRight,
  BarChart3,
  Plus,
  AlertTriangle,
  Package,
  ArrowDownLeft,
  ArrowUpRight,
  Loader2,
  X,
  CalendarClock,
} from 'lucide-react'
import { cn, formatCurrency } from '@/lib/utils'

interface PecaResumo {
  id: string
  nome: string
  codigo: string | null
  categoria: string
  curvaABC: string
  quantidade: number
  estoqueMinimo: number
  precoCompra: number
  precoVenda: number
}

interface DepositoResumo {
  id: string
  nome: string
  codigo: string
  cidade: string | null
  responsavel: string | null
  principal: boolean
  totalLotes: number
  totalUnidades: number
  valorEmEstoque: number
}

interface LoteItem {
  id: string
  pecaId: string
  depositoId: string
  codigoLote: string
  quantidade: number
  custoUnitario: number
  dataValidade: string | null
  status: string
  peca: { id: string; nome: string; codigo: string | null; curvaABC: string }
  deposito: { id: string; nome: string; codigo: string }
}

interface MovItem {
  id: string
  tipo: string
  quantidade: number
  motivo: string | null
  documento: string | null
  usuarioNome: string | null
  createdAt: string
  peca: { id: string; nome: string; codigo: string | null }
  depositoOrigem: { id: string; nome: string; codigo: string } | null
  depositoDestino: { id: string; nome: string; codigo: string } | null
}

interface EstoqueClientProps {
  pecas: PecaResumo[]
  depositosIniciais: DepositoResumo[]
  lotesIniciais: LoteItem[]
  movimentacoesIniciais: MovItem[]
  podeEditar: boolean
}

export function EstoqueClient({
  pecas,
  depositosIniciais,
  lotesIniciais,
  movimentacoesIniciais,
  podeEditar,
}: EstoqueClientProps) {
  const [aba, setAba] = useState<'depositos' | 'lotes' | 'movimentacoes' | 'abc'>('depositos')
  const [depositos, setDepositos] = useState<DepositoResumo[]>(depositosIniciais)
  const [lotes, setLotes] = useState<LoteItem[]>(lotesIniciais)
  const [movimentacoes, setMovimentacoes] = useState<MovItem[]>(movimentacoesIniciais)
  const [erro, setErro] = useState<string | null>(null)

  // Modais
  const [modalDeposito, setModalDeposito] = useState(false)
  const [modalLote, setModalLote] = useState(false)
  const [modalMov, setModalMov] = useState(false)
  const [salvando, setSalvando] = useState(false)

  // Form Depósito
  const [depNome, setDepNome] = useState('')
  const [depCodigo, setDepCodigo] = useState('')
  const [depCidade, setDepCidade] = useState('')
  const [depResp, setDepResp] = useState('')
  const [depPrincipal, setDepPrincipal] = useState(false)

  // Form Lote
  const [lotePecaId, setLotePecaId] = useState(pecas[0]?.id || '')
  const [loteDepositoId, setLoteDepositoId] = useState(depositos[0]?.id || '')
  const [loteCodigo, setLoteCodigo] = useState('')
  const [loteQtd, setLoteQtd] = useState('10')
  const [loteCusto, setLoteCusto] = useState('')
  const [loteValidade, setLoteValidade] = useState('')

  // Form Movimentação
  const [movTipo, setMovTipo] = useState<'TRANSFERENCIA' | 'ENTRADA' | 'SAIDA'>('TRANSFERENCIA')
  const [movPecaId, setMovPecaId] = useState(pecas[0]?.id || '')
  const [movLoteId, setMovLoteId] = useState('')
  const [movOrigemId, setMovOrigemId] = useState(depositos[0]?.id || '')
  const [movDestinoId, setMovDestinoId] = useState(depositos[1]?.id || depositos[0]?.id || '')
  const [movQtd, setMovQtd] = useState('1')
  const [movMotivo, setMovMotivo] = useState('')

  const metricas = useMemo(() => {
    const valorTotal = pecas.reduce((acc, p) => acc + p.quantidade * p.precoCompra, 0)
    const baixoMinimo = pecas.filter((p) => p.quantidade <= p.estoqueMinimo).length
    const hoje = new Date()
    const em30Dias = new Date(hoje.getTime() + 30 * 24 * 60 * 60 * 1000)
    const lotesAlerta = lotes.filter((l) => {
      if (!l.dataValidade || l.quantidade <= 0) return false
      return new Date(l.dataValidade) <= em30Dias
    }).length

    return {
      totalDepositos: depositos.length,
      totalLotesAtivos: lotes.filter((l) => l.quantidade > 0).length,
      lotesAlerta,
      baixoMinimo,
      valorTotal,
    }
  }, [pecas, depositos, lotes])

  // Cálculo dinâmico de Curva ABC
  const curvaABC = useMemo(() => {
    const itens = pecas
      .map((p) => ({
        ...p,
        valorImobilizado: p.quantidade * p.precoCompra,
      }))
      .sort((a, b) => b.valorImobilizado - a.valorImobilizado)

    const total = itens.reduce((acc, i) => acc + i.valorImobilizado, 0) || 1
    let acumulado = 0

    return itens.map((item) => {
      acumulado += item.valorImobilizado
      const pctAcumulado = (acumulado / total) * 100
      const classe = pctAcumulado <= 70 ? 'A' : pctAcumulado <= 90 ? 'B' : 'C'
      return { ...item, classe, pctParticipacao: (item.valorImobilizado / total) * 100 }
    })
  }, [pecas])

  async function handleCriarDeposito(e: React.FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErro(null)
    try {
      const res = await fetch('/api/estoque/depositos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: depNome,
          codigo: depCodigo,
          cidade: depCidade,
          responsavel: depResp,
          principal: depPrincipal,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Erro ao criar depósito')

      setDepositos((prev) => [
        ...(depPrincipal ? prev.map((d) => ({ ...d, principal: false })) : prev),
        { ...data, totalLotes: 0, totalUnidades: 0, valorEmEstoque: 0 },
      ])
      setDepNome('')
      setDepCodigo('')
      setDepCidade('')
      setDepResp('')
      setModalDeposito(false)
    } catch (err: any) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  async function handleCriarLote(e: React.FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErro(null)
    try {
      const res = await fetch('/api/estoque/lotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pecaId: lotePecaId,
          depositoId: loteDepositoId,
          codigoLote: loteCodigo,
          quantidade: Number(loteQtd) || 0,
          custoUnitario: Number(loteCusto) || 0,
          dataValidade: loteValidade || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Erro ao registrar lote')

      setLotes((prev) => [data, ...prev])
      setLoteCodigo('')
      setModalLote(false)
    } catch (err: any) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  async function handleMovimentar(e: React.FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErro(null)
    try {
      const res = await fetch('/api/estoque/movimentacoes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tipo: movTipo,
          pecaId: movPecaId,
          loteId: movLoteId || null,
          depositoOrigemId: movTipo === 'ENTRADA' ? null : movOrigemId,
          depositoDestinoId: movTipo === 'SAIDA' ? null : movDestinoId,
          quantidade: Number(movQtd) || 0,
          motivo: movMotivo,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Erro na movimentação')

      setMovimentacoes((prev) => [data, ...prev])
      setMovMotivo('')
      setModalMov(false)
    } catch (err: any) {
      setErro(err.message)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-primary" />
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Estoque Multi-depósito & Lotes
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Controle de múltiplos almoxarifados, rastreabilidade por lote, validade, transferências e Curva ABC.
          </p>
        </div>

        {podeEditar && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setModalDeposito(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Depósito
            </button>
            <button
              onClick={() => setModalLote(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              Registrar Lote
            </button>
            <button
              onClick={() => setModalMov(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors shadow-sm cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Movimentar / Transferir
            </button>
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Depósitos Ativos</span>
            <Warehouse className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-foreground">
            {metricas.totalDepositos}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Unidades de armazenagem</p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Lotes Rastreáveis</span>
            <Layers className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-foreground">
            {metricas.totalLotesAtivos}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {metricas.lotesAlerta > 0 ? `${metricas.lotesAlerta} vencendo em até 30 dias` : 'Sem vencimentos próximos'}
          </p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Valor Imobilizado</span>
            <Package className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-foreground">
            {formatCurrency(metricas.valorTotal)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Custo total em estoque</p>
        </div>

        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Ponto de Pedido</span>
            <AlertTriangle className={cn('w-4 h-4', metricas.baixoMinimo > 0 ? 'text-amber-500' : 'text-emerald-600')} />
          </div>
          <div className="text-2xl font-semibold tabular-nums mt-2 text-foreground">
            {metricas.baixoMinimo}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Itens abaixo do estoque mínimo</p>
        </div>
      </div>

      {erro && (
        <div className="rounded-md border border-rose-200 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-900 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          {erro}
        </div>
      )}

      {/* Abas */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border">
        {[
          { id: 'depositos', label: 'Depósitos', icon: Warehouse },
          { id: 'lotes', label: 'Lotes & Validade', icon: Layers },
          { id: 'movimentacoes', label: 'Movimentações', icon: ArrowLeftRight },
          { id: 'abc', label: 'Curva ABC', icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon
          const active = aba === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setAba(tab.id as any)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors cursor-pointer',
                active
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Conteúdo das Abas */}
      {aba === 'depositos' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {depositos.length === 0 ? (
            <div className="col-span-full rounded-md border border-dashed border-border bg-card p-10 text-center">
              <Warehouse className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
              <p className="text-sm font-medium text-foreground">Nenhum depósito cadastrado</p>
              <p className="text-xs text-muted-foreground mt-1">
                Crie o seu primeiro almoxarifado ou centro de distribuição para rastrear lotes.
              </p>
            </div>
          ) : (
            depositos.map((dep) => (
              <div key={dep.id} className="rounded-md border border-border bg-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-muted text-foreground">
                        {dep.codigo}
                      </span>
                      {dep.principal && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800">
                          Principal
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-foreground mt-1.5">{dep.nome}</h3>
                    <p className="text-[11px] text-muted-foreground">
                      {dep.cidade || 'Localização não informada'}
                      {dep.responsavel ? ` · Resp: ${dep.responsavel}` : ''}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-center">
                  <div>
                    <div className="text-xs font-semibold tabular-nums text-foreground">{dep.totalLotes}</div>
                    <div className="text-[10px] text-muted-foreground">Lotes</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold tabular-nums text-foreground">{dep.totalUnidades}</div>
                    <div className="text-[10px] text-muted-foreground">Unidades</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold tabular-nums text-foreground">
                      {formatCurrency(dep.valorEmEstoque)}
                    </div>
                    <div className="text-[10px] text-muted-foreground">Valor</div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {aba === 'lotes' && (
        <div className="rounded-md border border-border bg-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-[11px] text-muted-foreground">
                <th className="py-2.5 px-3 font-medium">Lote</th>
                <th className="py-2.5 px-3 font-medium">Peça / Item</th>
                <th className="py-2.5 px-3 font-medium">Depósito</th>
                <th className="py-2.5 px-3 font-medium text-right">Qtd</th>
                <th className="py-2.5 px-3 font-medium text-right">Custo Unit.</th>
                <th className="py-2.5 px-3 font-medium">Validade</th>
                <th className="py-2.5 px-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {lotes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    Nenhum lote registrado até o momento.
                  </td>
                </tr>
              ) : (
                lotes.map((lote) => {
                  const vencido = lote.dataValidade ? new Date(lote.dataValidade) < new Date() : false
                  return (
                    <tr key={lote.id} className="hover:bg-muted/30">
                      <td className="py-2.5 px-3 font-mono font-medium text-foreground">{lote.codigoLote}</td>
                      <td className="py-2.5 px-3 text-foreground">{lote.peca.nome}</td>
                      <td className="py-2.5 px-3 text-muted-foreground">
                        {lote.deposito.codigo} · {lote.deposito.nome}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-medium">{lote.quantidade}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatCurrency(lote.custoUnitario)}</td>
                      <td className="py-2.5 px-3">
                        {lote.dataValidade ? (
                          <span className={cn('inline-flex items-center gap-1', vencido ? 'text-rose-600 font-medium' : 'text-muted-foreground')}>
                            <CalendarClock className="w-3 h-3" />
                            {new Date(lote.dataValidade).toLocaleDateString('pt-BR')}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Sem validade</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={cn(
                            'px-1.5 py-0.5 rounded text-[10px] font-medium border',
                            lote.quantidade === 0
                              ? 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
                              : vencido
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                          )}
                        >
                          {lote.quantidade === 0 ? 'ESGOTADO' : vencido ? 'VENCIDO' : lote.status}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {aba === 'movimentacoes' && (
        <div className="rounded-md border border-border bg-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-[11px] text-muted-foreground">
                <th className="py-2.5 px-3 font-medium">Data</th>
                <th className="py-2.5 px-3 font-medium">Tipo</th>
                <th className="py-2.5 px-3 font-medium">Item</th>
                <th className="py-2.5 px-3 font-medium">Origem &rarr; Destino</th>
                <th className="py-2.5 px-3 font-medium text-right">Qtd</th>
                <th className="py-2.5 px-3 font-medium">Responsável / Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {movimentacoes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    Nenhuma movimentação registrada.
                  </td>
                </tr>
              ) : (
                movimentacoes.map((m) => (
                  <tr key={m.id} className="hover:bg-muted/30">
                    <td className="py-2.5 px-3 text-muted-foreground tabular-nums">
                      {new Date(m.createdAt).toLocaleString('pt-BR')}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border',
                          m.tipo === 'ENTRADA'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : m.tipo === 'SAIDA'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-blue-50 text-blue-700 border-blue-200'
                        )}
                      >
                        {m.tipo === 'ENTRADA' && <ArrowDownLeft className="w-3 h-3" />}
                        {m.tipo === 'SAIDA' && <ArrowUpRight className="w-3 h-3" />}
                        {m.tipo === 'TRANSFERENCIA' && <ArrowLeftRight className="w-3 h-3" />}
                        {m.tipo}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-medium text-foreground">{m.peca.nome}</td>
                    <td className="py-2.5 px-3 text-muted-foreground">
                      {m.depositoOrigem?.nome || '—'} &rarr; {m.depositoDestino?.nome || '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums font-semibold">{m.quantidade}</td>
                    <td className="py-2.5 px-3 text-muted-foreground">
                      {m.usuarioNome} {m.motivo ? `· ${m.motivo}` : ''}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {aba === 'abc' && (
        <div className="rounded-md border border-border bg-card overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-[11px] text-muted-foreground">
                <th className="py-2.5 px-3 font-medium">Classe</th>
                <th className="py-2.5 px-3 font-medium">Item / Peça</th>
                <th className="py-2.5 px-3 font-medium text-right">Saldo</th>
                <th className="py-2.5 px-3 font-medium text-right">Mínimo</th>
                <th className="py-2.5 px-3 font-medium text-right">Valor Imobilizado</th>
                <th className="py-2.5 px-3 font-medium text-right">% Participação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {curvaABC.map((item) => (
                <tr key={item.id} className="hover:bg-muted/30">
                  <td className="py-2.5 px-3">
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-bold border',
                        item.classe === 'A'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : item.classe === 'B'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      )}
                    >
                      Classe {item.classe}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-foreground">{item.nome}</td>
                  <td className={cn('py-2.5 px-3 text-right tabular-nums font-semibold', item.quantidade <= item.estoqueMinimo ? 'text-rose-600' : 'text-foreground')}>
                    {item.quantidade}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-muted-foreground">{item.estoqueMinimo}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums font-medium">{formatCurrency(item.valorImobilizado)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-muted-foreground">
                    {item.pctParticipacao.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Novo Depósito */}
      <AnimatePresence>
        {modalDeposito && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="w-full max-w-md rounded-md border border-border bg-card shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h2 className="text-sm font-semibold">Novo Depósito / Almoxarifado</h2>
                <button onClick={() => setModalDeposito(false)} className="text-muted-foreground hover:text-foreground cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCriarDeposito} className="p-4 space-y-3">
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium mb-1">Nome *</label>
                    <input required value={depNome} onChange={(e) => setDepNome(e.target.value)} placeholder="Ex: Matriz São Paulo" className="w-full text-xs bg-background border border-border rounded-md px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Código *</label>
                    <input required value={depCodigo} onChange={(e) => setDepCodigo(e.target.value)} placeholder="CD-01" className="w-full text-xs bg-background border border-border rounded-md px-3 py-2 uppercase" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Cidade</label>
                    <input value={depCidade} onChange={(e) => setDepCidade(e.target.value)} placeholder="São Paulo - SP" className="w-full text-xs bg-background border border-border rounded-md px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Responsável</label>
                    <input value={depResp} onChange={(e) => setDepResp(e.target.value)} placeholder="Nome do gestor" className="w-full text-xs bg-background border border-border rounded-md px-3 py-2" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input type="checkbox" checked={depPrincipal} onChange={(e) => setDepPrincipal(e.target.checked)} />
                  Definir como depósito principal
                </label>
                <div className="flex justify-end gap-2 pt-2 border-t border-border">
                  <button type="button" onClick={() => setModalDeposito(false)} className="px-3 py-1.5 rounded-md border border-border text-xs">Cancelar</button>
                  <button type="submit" disabled={salvando} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium">
                    {salvando && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Salvar Depósito
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Registrar Lote */}
      <AnimatePresence>
        {modalLote && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="w-full max-w-md rounded-md border border-border bg-card shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h2 className="text-sm font-semibold">Registrar Lote de Entrada</h2>
                <button onClick={() => setModalLote(false)} className="text-muted-foreground hover:text-foreground cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCriarLote} className="p-4 space-y-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Item / Peça *</label>
                  <select required value={lotePecaId} onChange={(e) => setLotePecaId(e.target.value)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2">
                    {pecas.map((p) => (
                      <option key={p.id} value={p.id}>{p.nome}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Depósito *</label>
                  <select required value={loteDepositoId} onChange={(e) => setLoteDepositoId(e.target.value)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2">
                    {depositos.map((d) => (
                      <option key={d.id} value={d.id}>{d.codigo} - {d.nome}</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Código do Lote *</label>
                    <input required value={loteCodigo} onChange={(e) => setLoteCodigo(e.target.value)} placeholder="LOTE-2026-01" className="w-full text-xs bg-background border border-border rounded-md px-3 py-2 uppercase" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Quantidade *</label>
                    <input required type="number" min="1" value={loteQtd} onChange={(e) => setLoteQtd(e.target.value)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Custo Unitário (R$)</label>
                    <input type="number" step="0.01" min="0" value={loteCusto} onChange={(e) => setLoteCusto(e.target.value)} placeholder="0.00" className="w-full text-xs bg-background border border-border rounded-md px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Validade</label>
                    <input type="date" value={loteValidade} onChange={(e) => setLoteValidade(e.target.value)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-border">
                  <button type="button" onClick={() => setModalLote(false)} className="px-3 py-1.5 rounded-md border border-border text-xs">Cancelar</button>
                  <button type="submit" disabled={salvando} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium">
                    {salvando && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Registrar Entrada
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Movimentação */}
      <AnimatePresence>
        {modalMov && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="w-full max-w-md rounded-md border border-border bg-card shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h2 className="text-sm font-semibold">Movimentar ou Transferir Estoque</h2>
                <button onClick={() => setModalMov(false)} className="text-muted-foreground hover:text-foreground cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleMovimentar} className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Operação</label>
                    <select value={movTipo} onChange={(e) => setMovTipo(e.target.value as any)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2">
                      <option value="TRANSFERENCIA">Transferência</option>
                      <option value="ENTRADA">Entrada</option>
                      <option value="SAIDA">Saída</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Quantidade *</label>
                    <input required type="number" min="1" value={movQtd} onChange={(e) => setMovQtd(e.target.value)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Item / Peça *</label>
                  <select required value={movPecaId} onChange={(e) => setMovPecaId(e.target.value)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2">
                    {pecas.map((p) => (
                      <option key={p.id} value={p.id}>{p.nome} (Saldo: {p.quantidade})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Lote (opcional)</label>
                  <select value={movLoteId} onChange={(e) => setMovLoteId(e.target.value)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2">
                    <option value="">Sem vínculo de lote específico</option>
                    {lotes
                      .filter((l) => l.pecaId === movPecaId && l.quantidade > 0)
                      .map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.codigoLote} ({l.deposito.codigo} · {l.quantidade} un)
                        </option>
                      ))}
                  </select>
                </div>
                {movTipo !== 'ENTRADA' && (
                  <div>
                    <label className="block text-xs font-medium mb-1">Depósito de Origem</label>
                    <select value={movOrigemId} onChange={(e) => setMovOrigemId(e.target.value)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2">
                      {depositos.map((d) => (
                        <option key={d.id} value={d.id}>{d.codigo} - {d.nome}</option>
                      ))}
                    </select>
                  </div>
                )}
                {movTipo !== 'SAIDA' && (
                  <div>
                    <label className="block text-xs font-medium mb-1">Depósito de Destino</label>
                    <select value={movDestinoId} onChange={(e) => setMovDestinoId(e.target.value)} className="w-full text-xs bg-background border border-border rounded-md px-3 py-2">
                      {depositos.map((d) => (
                        <option key={d.id} value={d.id}>{d.codigo} - {d.nome}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium mb-1">Motivo / Observação</label>
                  <input value={movMotivo} onChange={(e) => setMovMotivo(e.target.value)} placeholder="Ex: Remanejamento para filial" className="w-full text-xs bg-background border border-border rounded-md px-3 py-2" />
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-border">
                  <button type="button" onClick={() => setModalMov(false)} className="px-3 py-1.5 rounded-md border border-border text-xs">Cancelar</button>
                  <button type="submit" disabled={salvando} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium">
                    {salvando && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Confirmar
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
