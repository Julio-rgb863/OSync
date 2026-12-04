import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { analisarAprovacaoComIA } from '@/lib/aprovacoes-ai'

// GET /api/aprovacoes — Lista aprovações com etapas e métricas
export async function GET(req: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const tipo = searchParams.get('tipo')

  const where: any = {}
  if (status && status !== 'TODOS') where.status = status
  if (tipo && tipo !== 'TODOS') where.tipo = tipo

  const aprovacoes = await prisma.aprovacao.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }],
    include: {
      etapas: {
        orderBy: { ordem: 'asc' },
      },
    },
  })

  const todas = await prisma.aprovacao.findMany({
    select: { status: true, valor: true, scoreRiscoIA: true },
  })

  const pendentes = todas.filter((a) => a.status === 'PENDENTE' || a.status === 'EM_ANALISE')
  const aprovadas = todas.filter((a) => a.status === 'APROVADO')
  const rejeitadas = todas.filter((a) => a.status === 'REJEITADO')

  const valorPendente = pendentes.reduce((acc, a) => acc + a.valor, 0)
  const scoreMedioRisco =
    pendentes.length > 0
      ? Math.round(pendentes.reduce((acc, a) => acc + a.scoreRiscoIA, 0) / pendentes.length)
      : 0

  return NextResponse.json({
    aprovacoes,
    resumo: {
      total: todas.length,
      pendentes: pendentes.length,
      aprovadas: aprovadas.length,
      rejeitadas: rejeitadas.length,
      valorPendente,
      scoreMedioRisco,
    },
  })
}

// POST /api/aprovacoes — Cria solicitação de aprovação com workflow e análise de IA
export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const body = await req.json()
  const user = session.user as any

  if (!body.titulo?.trim()) {
    return NextResponse.json({ error: 'Título da solicitação é obrigatório' }, { status: 400 })
  }

  const tipo = body.tipo || 'COMPRA'
  const valor = Number(body.valor) || 0
  const prioridade = body.prioridade || 'MEDIA'

  // Verifica regras de alçada ou usa padrão inteligente (valor >= 5000 exige 2 etapas)
  const regra = await prisma.regraAprovacao.findFirst({
    where: {
      tipo,
      ativo: true,
      valorMinimo: { lte: valor },
    },
    orderBy: { valorMinimo: 'desc' },
  })

  const totalEtapas = regra?.etapasNecessarias ?? (valor >= 5000 ? 2 : 1)

  // Análise automática pela IA Analítica
  const ia = await analisarAprovacaoComIA({
    tipo,
    valor,
    titulo: body.titulo.trim(),
    prioridade,
  })

  const etapasCreate =
    totalEtapas === 2
      ? [
          { ordem: 1, nome: 'Validação Técnica / Operacional', roleResponsavel: 'TECNICO', status: 'PENDENTE' },
          { ordem: 2, nome: 'Aprovação Executiva / Financeira', roleResponsavel: 'ADMIN', status: 'PENDENTE' },
        ]
      : [{ ordem: 1, nome: 'Aprovação Gerencial', roleResponsavel: regra?.roleAprovador || 'ADMIN', status: 'PENDENTE' }]

  const nova = await prisma.aprovacao.create({
    data: {
      titulo: body.titulo.trim(),
      descricao: body.descricao?.trim() || null,
      tipo,
      entidadeId: body.entidadeId || null,
      valor,
      status: 'PENDENTE',
      prioridade,
      solicitanteId: user.id,
      solicitanteNome: user.name || user.email || 'Usuário',
      recomendacaoIA: ia.recomendacaoIA,
      scoreRiscoIA: ia.scoreRiscoIA,
      etapaAtual: 1,
      totalEtapas,
      etapas: {
        create: etapasCreate,
      },
    },
    include: {
      etapas: { orderBy: { ordem: 'asc' } },
    },
  })

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      entity: 'Aprovacao',
      entityId: nova.id,
      action: 'CREATE',
      diffAfter: JSON.stringify({
        titulo: nova.titulo,
        tipo: nova.tipo,
        valor: nova.valor,
        scoreRiscoIA: nova.scoreRiscoIA,
      }),
    },
  })

  return NextResponse.json(nova, { status: 201 })
}
