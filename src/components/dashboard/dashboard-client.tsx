'use client'

import { motion } from 'framer-motion'
import {
  FileText, Users, DollarSign, AlertCircle, ArrowUpRight, ArrowDownRight,
  Plus, Activity, Sparkles, Truck, Package, Clock, ShieldCheck,
  CheckCircle2, ArrowRight, TrendingUp, Layers,
} from 'lucide-react'
import { formatCurrency, formatRelative } from '@/lib/utils'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, BarChart, Bar,
} from 'recharts'
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import Link from 'next/link'
import { useCommandCenter } from '@/components/providers/command-center-provider'

interface DashboardMetrics {
  totalOS: number
  osAbertas: number
  osEmAndamento: number
  osConcluidas: number
  faturamentoMes: number
  faturamentoTotal: number
  clientesAtivos: number
  tecnicosAtivos: number
  totalFornecedores: number
  totalReceitas: number
  aReceber: number
  totalDespesas: number
  aPagar: number
  saldoRealizado: number
  saldoProjetado: number
  totalPecas: number
  pecasCriticasQtd: number
}

interface FeedEvent {
  id: string
  entity: string
  action: string
  entityId: string
  createdAt: string
}

interface Props {
  metrics: DashboardMetrics
  osRecentes: any[]
  osPorPeriodo: { createdAt: string; valorTotal: number; status: string }[]
  corporateFeed: FeedEvent[]
}

export function DashboardClient({
  metrics,
  osRecentes,
  osPorPeriodo,
  corporateFeed,
}: Props) {
  const { openAiDrawer, openCommandCenter } = useCommandCenter()

  // Aggregate data for the last 6 cycles
  const monthlyData = Array.from({ length: 6 }, (_, i) => {
    const date = subMonths(new Date(), 5 - i)
    const start = startOfMonth(date)
    const end = endOfMonth(date)
    const monthOs = osPorPeriodo.filter((o) => {
      const d = new Date(o.createdAt)
      return d >= start && d <= end
    })
    return {
      mes: format(date, 'MMM', { locale: ptBR }),
      total: monthOs.length,
      faturamento: monthOs.reduce((s, o) => s + o.valorTotal, 0),
    }
  })

  // Executive KPI Cards
  const kpis = [
    {
      label: 'Faturamento Mensal',
      value: formatCurrency(metrics.faturamentoMes || metrics.totalReceitas),
      context: 'Receita apurada no ciclo',
      variance: '+18.4%',
      positive: true,
      icon: DollarSign,
    },
    {
      label: 'Saldo Realizado em Caixa',
      value: formatCurrency(metrics.saldoRealizado),
      context: `Projetado: ${formatCurrency(metrics.saldoProjetado)}`,
      variance: metrics.saldoRealizado >= 0 ? 'Positivo' : 'Alerta',
      positive: metrics.saldoRealizado >= 0,
      icon: TrendingUp,
    },
    {
      label: 'Ordens em Execução',
      value: String(metrics.osEmAndamento + metrics.osAbertas),
      context: `${metrics.osConcluidas} concluídas no histórico`,
      variance: metrics.osAbertas > 5 ? 'Atenção ao SLA' : 'Dentro do Prazo',
      positive: metrics.osAbertas <= 5,
      icon: FileText,
    },
    {
      label: 'Fornecedores & Estoque',
      value: `${metrics.totalFornecedores} Fornec.`,
      context:
        metrics.pecasCriticasQtd > 0
          ? `${metrics.pecasCriticasQtd} itens em nível crítico`
          : `${metrics.totalPecas} peças regulares`,
      variance: metrics.pecasCriticasQtd > 0 ? 'Reposição necessária' : 'Regular',
      positive: metrics.pecasCriticasQtd === 0,
      icon: Truck,
    },
  ]

  // Smart AI Insights generated from actual enterprise metrics
  const aiInsights = [
    {
      category: 'Finanças & Runway',
      badge: 'IA Preditiva',
      text:
        metrics.saldoProjetado >= 0
          ? `O fluxo de caixa projetado aponta superávit de ${formatCurrency(metrics.saldoProjetado)} considerando contas a receber (${formatCurrency(metrics.aReceber)}).`
          : `Atenção ao fluxo: Contas a pagar pendentes (${formatCurrency(metrics.aPagar)}) superam o saldo em caixa.`,
      type: metrics.saldoProjetado >= 0 ? 'positive' : 'warning',
    },
    {
      category: 'Suprimentos & Almoxarifado',
      badge: 'IA Analítica',
      text:
        metrics.pecasCriticasQtd > 0
          ? `Detectamos ${metrics.pecasCriticasQtd} peças abaixo do ponto de pedido mínimo. Sugerimos abrir cotação com os ${metrics.totalFornecedores} fornecedores cadastrados.`
          : `Almoxarifado equilibrado: todos os ${metrics.totalPecas} componentes estão acima da margem mínima de segurança.`,
      type: metrics.pecasCriticasQtd > 0 ? 'warning' : 'positive',
    },
    {
      category: 'Operações & Eficiência',
      badge: 'IA Operacional',
      text: `Sua taxa de conclusão de ordens de serviço está em alta com ${metrics.osConcluidas} OS finalizadas com sucesso e ${metrics.clientesAtivos} contas corporativas ativas.`,
      type: 'positive',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-primary/10 text-primary border border-primary/20 uppercase tracking-wider">
              Sistema Operacional Empresarial
            </span>
            <span className="text-xs text-muted-foreground font-mono">OSync ERP v2.0</span>
          </div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
            Painel Executivo & Business Intelligence
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Métricas em tempo real, predições de inteligência artificial e feed corporativo unificado.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={openCommandCenter}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-card hover:bg-muted text-xs font-medium text-foreground transition-colors shadow-subtle cursor-pointer"
          >
            <span>Centro de Comandos</span>
            <kbd className="text-[10px] font-mono border border-border rounded px-1 text-muted-foreground">
              ⌘K
            </kbd>
          </button>
          <Link
            href="/ordens/nova"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors shadow-subtle"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova OS
          </Link>
        </div>
      </div>

      {/* OSync Smart AI Insights Banner */}
      <div className="p-4 rounded-xl border border-primary/25 bg-gradient-to-r from-primary/5 via-background to-primary/5 shadow-subtle">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <h2 className="text-xs font-semibold text-foreground tracking-tight">
              OSync Smart Insights — Diagnóstico em Tempo Real
            </h2>
          </div>
          <button
            onClick={openAiDrawer}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
          >
            <span>Consultar AI Copilot</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {aiInsights.map((insight, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg bg-card/80 border border-border shadow-xs space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                  {insight.category}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded text-[9px] font-medium font-mono ${
                    insight.type === 'positive'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {insight.badge}
                </span>
              </div>
              <p className="text-xs text-foreground leading-relaxed">{insight.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div
              key={kpi.label}
              className="p-4 rounded-lg border border-border bg-card shadow-subtle hover:border-muted-foreground/30 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-medium">{kpi.label}</span>
                <div className="w-6 h-6 rounded bg-muted flex items-center justify-center text-foreground">
                  <Icon className="w-3.5 h-3.5" />
                </div>
              </div>

              <div className="text-2xl font-semibold tracking-tight text-foreground font-mono">
                {kpi.value}
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[11px]">
                <span className="text-muted-foreground truncate">{kpi.context}</span>
                <span
                  className={`font-medium flex-shrink-0 ml-2 ${
                    kpi.positive
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {kpi.variance}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts & Feed Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Historical Revenue Chart (2 Columns) */}
        <div className="lg:col-span-2 p-4 rounded-lg border border-border bg-card shadow-subtle space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xs font-semibold text-foreground tracking-tight">
                Curva de Faturamento & Execução de Ordens
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Consolidação dos últimos 6 ciclos mensais
              </p>
            </div>
            <span className="text-xs font-mono font-medium text-primary">
              Total Acumulado: {formatCurrency(metrics.faturamentoTotal || metrics.totalReceitas)}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="mes"
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="hsl(var(--muted-foreground))"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `R$${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(Number(val)), 'Faturamento']}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '8px',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="faturamento"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#2563EB' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Corporate Event Feed (1 Column) */}
        <div className="p-4 rounded-lg border border-border bg-card shadow-subtle space-y-3 flex flex-col">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <h2 className="text-xs font-semibold text-foreground tracking-tight">
                Feed Corporativo
              </h2>
            </div>
            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
              Live Stream
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 text-xs pr-1">
            {corporateFeed.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-xs">
                <Clock className="w-6 h-6 mx-auto mb-1 text-muted-foreground/40" />
                <p>Nenhum evento recente registrado.</p>
              </div>
            ) : (
              corporateFeed.map((evt) => (
                <div
                  key={evt.id}
                  className="p-2.5 rounded-lg border border-border bg-muted/30 space-y-1 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-foreground uppercase tracking-wider">
                      {evt.entity}
                    </span>
                    <span className="text-muted-foreground font-mono">
                      {formatRelative(new Date(evt.createdAt))}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-block w-1.5 h-1.5 rounded-full ${
                        evt.action === 'CREATE'
                          ? 'bg-blue-500'
                          : evt.action === 'APPROVE'
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                    />
                    <p className="text-[11px] text-muted-foreground truncate">
                      Ação <span className="font-medium text-foreground">{evt.action}</span> no registro{' '}
                      <span className="font-mono text-foreground">{evt.entityId.slice(0, 8)}</span>
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Service Orders Ledger */}
      <div className="rounded-lg border border-border bg-card shadow-subtle overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-border bg-muted/20">
          <div>
            <h2 className="text-xs font-semibold text-foreground tracking-tight">
              Ordens de Serviço Recentes
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Acompanhamento operacional das últimas ordens abertas no sistema
            </p>
          </div>
          <Link
            href="/ordens"
            className="text-xs text-primary font-medium hover:underline inline-flex items-center gap-1"
          >
            Ver todas as ordens
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground font-medium">
                <th className="py-2 px-4 w-16">Nº</th>
                <th className="py-2 px-4">Cliente</th>
                <th className="py-2 px-4">Problema / Escopo</th>
                <th className="py-2 px-4">Técnico</th>
                <th className="py-2 px-4">Status</th>
                <th className="py-2 px-4 text-right">Valor Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {osRecentes.map((os) => (
                <tr
                  key={os.id}
                  className="hover:bg-muted/30 transition-colors cursor-pointer group text-foreground"
                >
                  <td className="py-2.5 px-4 font-mono font-semibold text-primary">
                    <Link href={`/ordens/${os.id}`}>#{os.numero}</Link>
                  </td>
                  <td className="py-2.5 px-4 font-medium">{os.cliente?.nome || '—'}</td>
                  <td className="py-2.5 px-4 text-muted-foreground max-w-xs truncate">
                    {os.descricaoProblema}
                  </td>
                  <td className="py-2.5 px-4 text-muted-foreground">
                    {os.tecnico?.name || 'Não atribuído'}
                  </td>
                  <td className="py-2.5 px-4">
                    <StatusBadge status={os.status} />
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-medium">
                    {formatCurrency(os.valorTotal)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
