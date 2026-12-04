import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// PATCH /api/aprovacoes/[id]/acao — Aprovar ou Rejeitar etapa atual do workflow
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const user = session.user as any
  const role = user.role as string
  if (role !== 'ADMIN' && role !== 'TECNICO') {
    return NextResponse.json({ error: 'Permissão insuficiente para decidir aprovações' }, { status: 403 })
  }

  const { id } = await context.params
  const body = await req.json()
  const acao = body.acao as 'APROVAR' | 'REJEITAR'
  const justificativa = body.justificativa?.trim() || null

  if (acao !== 'APROVAR' && acao !== 'REJEITAR') {
    return NextResponse.json({ error: 'Ação inválida. Use APROVAR ou REJEITAR.' }, { status: 400 })
  }

  const aprovacao = await prisma.aprovacao.findUnique({
    where: { id },
    include: { etapas: { orderBy: { ordem: 'asc' } } },
  })

  if (!aprovacao) {
    return NextResponse.json({ error: 'Aprovação não encontrada' }, { status: 404 })
  }

  if (aprovacao.status === 'APROVADO' || aprovacao.status === 'REJEITADO') {
    return NextResponse.json({ error: 'Esta solicitação já foi finalizada' }, { status: 400 })
  }

  const etapaAtualObj = aprovacao.etapas.find((e) => e.ordem === aprovacao.etapaAtual)
  if (!etapaAtualObj) {
    return NextResponse.json({ error: 'Etapa atual não encontrada' }, { status: 400 })
  }

  if (etapaAtualObj.roleResponsavel === 'ADMIN' && role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Esta etapa exige aprovação de um Administrador' },
      { status: 403 }
    )
  }

  const agora = new Date()

  // Atualiza a etapa atual
  await prisma.etapaAprovacao.update({
    where: { id: etapaAtualObj.id },
    data: {
      status: acao === 'APROVAR' ? 'APROVADO' : 'REJEITADO',
      decisorId: user.id,
      decisorNome: user.name || user.email || 'Aprovador',
      comentario: justificativa,
      decididoEm: agora,
    },
  })

  let novoStatus = aprovacao.status
  let novaEtapa = aprovacao.etapaAtual
  let dataDecisao: Date | null = null

  if (acao === 'REJEITAR') {
    novoStatus = 'REJEITADO'
    dataDecisao = agora
  } else if (aprovacao.etapaAtual < aprovacao.totalEtapas) {
    novoStatus = 'EM_ANALISE'
    novaEtapa = aprovacao.etapaAtual + 1
  } else {
    novoStatus = 'APROVADO'
    dataDecisao = agora
  }

  const atualizada = await prisma.aprovacao.update({
    where: { id },
    data: {
      status: novoStatus,
      etapaAtual: novaEtapa,
      aprovadorId: user.id,
      aprovadorNome: user.name || user.email || 'Aprovador',
      justificativa: justificativa ?? aprovacao.justificativa,
      dataDecisao,
    },
    include: {
      etapas: { orderBy: { ordem: 'asc' } },
    },
  })

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      entity: 'Aprovacao',
      entityId: id,
      action: acao === 'APROVAR' ? 'APPROVE' : 'UPDATE',
      diffBefore: JSON.stringify({ status: aprovacao.status, etapaAtual: aprovacao.etapaAtual }),
      diffAfter: JSON.stringify({
        status: atualizada.status,
        etapaAtual: atualizada.etapaAtual,
        justificativa,
      }),
    },
  })

  return NextResponse.json(atualizada)
}
