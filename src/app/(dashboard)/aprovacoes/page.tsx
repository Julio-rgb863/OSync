import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { AprovacoesClient, AprovacaoItem } from '@/components/aprovacoes/aprovacoes-client'

export default async function AprovacoesPage() {
  const session = await auth()
  const role = ((session?.user as any)?.role as string) || 'ATENDENTE'
  const podeDecidir = role === 'ADMIN' || role === 'TECNICO'

  const aprovacoesDb = await prisma.aprovacao.findMany({
    orderBy: [{ createdAt: 'desc' }],
    include: {
      etapas: { orderBy: { ordem: 'asc' } },
    },
  })

  const aprovacoes: AprovacaoItem[] = aprovacoesDb.map((a) => ({
    id: a.id,
    titulo: a.titulo,
    descricao: a.descricao,
    tipo: a.tipo,
    entidadeId: a.entidadeId,
    valor: a.valor,
    status: a.status,
    prioridade: a.prioridade,
    solicitanteNome: a.solicitanteNome,
    aprovadorNome: a.aprovadorNome,
    recomendacaoIA: a.recomendacaoIA,
    scoreRiscoIA: a.scoreRiscoIA,
    etapaAtual: a.etapaAtual,
    totalEtapas: a.totalEtapas,
    justificativa: a.justificativa,
    dataDecisao: a.dataDecisao ? a.dataDecisao.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
    etapas: a.etapas.map((e) => ({
      id: e.id,
      ordem: e.ordem,
      nome: e.nome,
      roleResponsavel: e.roleResponsavel,
      status: e.status,
      decisorNome: e.decisorNome,
      comentario: e.comentario,
      decididoEm: e.decididoEm ? e.decididoEm.toISOString() : null,
    })),
  }))

  return (
    <AprovacoesClient
      aprovacoesIniciais={aprovacoes}
      userRole={role}
      podeDecidir={podeDecidir}
    />
  )
}
