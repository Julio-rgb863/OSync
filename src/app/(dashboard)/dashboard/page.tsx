import { prisma } from '@/lib/prisma'
import { DashboardClient } from '@/components/dashboard/dashboard-client'
import { subMonths, startOfMonth } from 'date-fns'

export default async function DashboardPage() {
  const inicioMes = startOfMonth(new Date())
  const seisAtras = subMonths(new Date(), 5)

  const [
    totalOS,
    osAbertas,
    osEmAndamento,
    osConcluidas,
    clientesAtivos,
    tecnicosAtivos,
    fatMes,
    fatTotal,
    osRecentes,
    osPorPeriodo,
    titulosDb,
    pecasDb,
    totalFornecedores,
    auditLogsDb,
  ] = await Promise.all([
    prisma.ordemDeServico.count(),
    prisma.ordemDeServico.count({ where: { status: 'ABERTA' } }),
    prisma.ordemDeServico.count({ where: { status: 'EM_ANDAMENTO' } }),
    prisma.ordemDeServico.count({ where: { status: 'CONCLUIDA' } }),
    prisma.cliente.count({ where: { ativo: true } }),
    prisma.user.count({ where: { role: 'TECNICO', ativo: true } }),
    prisma.ordemDeServico.aggregate({
      _sum: { valorTotal: true },
      where: { status: { in: ['CONCLUIDA', 'ENTREGUE'] }, dataConclusao: { gte: inicioMes } },
    }),
    prisma.ordemDeServico.aggregate({
      _sum: { valorTotal: true },
      where: { status: { in: ['CONCLUIDA', 'ENTREGUE'] } },
    }),
    prisma.ordemDeServico.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        cliente: { select: { nome: true } },
        tecnico: { select: { name: true } },
      },
    }),
    prisma.ordemDeServico.findMany({
      where: { createdAt: { gte: startOfMonth(seisAtras) } },
      select: { createdAt: true, valorTotal: true, status: true },
    }),
    prisma.tituloFinanceiro.findMany(),
    prisma.peca.findMany({ where: { ativo: true } }),
    prisma.fornecedor.count({ where: { ativo: true } }),
    prisma.auditLog.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
    }),
  ])

  // Consolidação Financeira
  const totalReceitas = titulosDb
    .filter((t) => t.tipo === 'RECEITA' && t.status === 'PAGO')
    .reduce((acc, t) => acc + t.valor, 0)

  const aReceber = titulosDb
    .filter((t) => t.tipo === 'RECEITA' && t.status === 'PENDENTE')
    .reduce((acc, t) => acc + t.valor, 0)

  const totalDespesas = titulosDb
    .filter((t) => t.tipo === 'DESPESA' && t.status === 'PAGO')
    .reduce((acc, t) => acc + t.valor, 0)

  const aPagar = titulosDb
    .filter((t) => t.tipo === 'DESPESA' && t.status === 'PENDENTE')
    .reduce((acc, t) => acc + t.valor, 0)

  const saldoRealizado = totalReceitas - totalDespesas
  const saldoProjetado = saldoRealizado + (aReceber - aPagar)

  // Itens em estoque crítico
  const pecasCriticas = pecasDb.filter((p) => p.quantidade <= p.estoqueMinimo)

  // Feed Corporativo Unificado
  const corporateFeed = auditLogsDb.map((log) => ({
    id: log.id,
    entity: log.entity,
    action: log.action,
    entityId: log.entityId,
    createdAt: log.createdAt.toISOString(),
  }))

  return (
    <DashboardClient
      metrics={{
        totalOS,
        osAbertas,
        osEmAndamento,
        osConcluidas,
        faturamentoMes: fatMes._sum.valorTotal ?? 0,
        faturamentoTotal: fatTotal._sum.valorTotal ?? 0,
        clientesAtivos,
        tecnicosAtivos,
        totalFornecedores,
        totalReceitas,
        aReceber,
        totalDespesas,
        aPagar,
        saldoRealizado,
        saldoProjetado,
        totalPecas: pecasDb.length,
        pecasCriticasQtd: pecasCriticas.length,
      }}
      osRecentes={osRecentes.map((os) => ({
        ...os,
        createdAt: os.createdAt.toISOString(),
        updatedAt: os.updatedAt.toISOString(),
        dataConclusao: os.dataConclusao ? os.dataConclusao.toISOString() : null,
      }))}
      osPorPeriodo={osPorPeriodo.map((p) => ({
        ...p,
        createdAt: p.createdAt.toISOString(),
      }))}
      corporateFeed={corporateFeed}
    />
  )
}
