import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { CRMPipelineClient, OportunidadeItem, CRMResumo } from '@/components/crm/crm-pipeline-client'

export default async function CRMPage() {
  const [oportunidadesDb, clientesDb] = await Promise.all([
    prisma.oportunidade.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        cliente: { select: { id: true, nome: true } },
        lead: { select: { id: true, nome: true } },
      },
    }),
    prisma.cliente.findMany({
      where: { ativo: true },
      select: { id: true, nome: true },
      orderBy: { nome: 'asc' },
    }),
  ])

  // Métricas do Pipeline
  const totalPipeline = oportunidadesDb
    .filter((o) => o.estagio !== 'PERDIDO')
    .reduce((acc, o) => acc + o.valor, 0)

  const totalPonderado = oportunidadesDb
    .filter((o) => o.estagio !== 'PERDIDO' && o.estagio !== 'GANHO')
    .reduce((acc, o) => acc + (o.valor * o.probabilidade) / 100, 0)

  const ganhas = oportunidadesDb.filter((o) => o.estagio === 'GANHO').length
  const totalFinalizadas = oportunidadesDb.filter((o) => o.estagio === 'GANHO' || o.estagio === 'PERDIDO').length
  const taxaConversao = totalFinalizadas > 0 ? `${((ganhas / totalFinalizadas) * 100).toFixed(1)}%` : '100%'

  const resumo: CRMResumo = {
    totalPipeline,
    totalPonderado,
    ativas: oportunidadesDb.filter((o) => o.estagio !== 'GANHO' && o.estagio !== 'PERDIDO').length,
    ganhas,
    taxaConversao,
  }

  const oportunidades: OportunidadeItem[] = oportunidadesDb.map((o) => ({
    id: o.id,
    titulo: o.titulo,
    clienteId: o.clienteId,
    leadId: o.leadId,
    estagio: o.estagio,
    valor: o.valor,
    probabilidade: o.probabilidade,
    previsaoFechamento: o.previsaoFechamento ? o.previsaoFechamento.toISOString() : null,
    motivoPerda: o.motivoPerda,
    cliente: o.cliente,
    lead: o.lead,
  }))

  return (
    <CRMPipelineClient
      oportunidadesIniciais={oportunidades}
      resumoInicial={resumo}
      clientes={clientesDb}
    />
  )
}
