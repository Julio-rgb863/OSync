import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/estoque/lotes — Lista lotes com validade, peça e depósito
export async function GET(req: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const depositoId = searchParams.get('depositoId')
  const pecaId = searchParams.get('pecaId')

  const where: any = {}
  if (depositoId && depositoId !== 'TODOS') where.depositoId = depositoId
  if (pecaId && pecaId !== 'TODOS') where.pecaId = pecaId

  const lotes = await prisma.loteEstoque.findMany({
    where,
    orderBy: [{ dataValidade: 'asc' }, { createdAt: 'desc' }],
    include: {
      peca: { select: { id: true, nome: true, codigo: true, curvaABC: true } },
      deposito: { select: { id: true, nome: true, codigo: true } },
    },
  })

  return NextResponse.json(lotes)
}

// POST /api/estoque/lotes — Registra novo lote (entrada inicial) e atualiza saldo da peça
export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const user = session.user as any
  if (!['ADMIN', 'TECNICO'].includes(user.role)) {
    return NextResponse.json({ error: 'Sem permissão para registrar lotes' }, { status: 403 })
  }

  const body = await req.json()
  const { pecaId, depositoId, codigoLote, quantidade, custoUnitario, dataFabricacao, dataValidade, documento } = body

  if (!pecaId || !depositoId || !codigoLote?.trim()) {
    return NextResponse.json({ error: 'Peça, depósito e código do lote são obrigatórios' }, { status: 400 })
  }

  const qtd = Math.max(0, Number(quantidade) || 0)
  const custo = Math.max(0, Number(custoUnitario) || 0)

  const novoLote = await prisma.$transaction(async (tx) => {
    const lote = await tx.loteEstoque.create({
      data: {
        pecaId,
        depositoId,
        codigoLote: codigoLote.trim().toUpperCase(),
        quantidade: qtd,
        custoUnitario: custo,
        dataFabricacao: dataFabricacao ? new Date(dataFabricacao) : null,
        dataValidade: dataValidade ? new Date(dataValidade) : null,
        status: qtd > 0 ? 'ATIVO' : 'ESGOTADO',
      },
      include: {
        peca: { select: { id: true, nome: true, codigo: true, curvaABC: true } },
        deposito: { select: { id: true, nome: true, codigo: true } },
      },
    })

    if (qtd > 0) {
      await tx.peca.update({
        where: { id: pecaId },
        data: {
          quantidade: { increment: qtd },
          ...(custo > 0 ? { precoCompra: custo } : {}),
        },
      })

      await tx.movimentacaoEstoque.create({
        data: {
          pecaId,
          loteId: lote.id,
          tipo: 'ENTRADA',
          quantidade: qtd,
          depositoDestinoId: depositoId,
          motivo: `Entrada de lote ${lote.codigoLote}`,
          documento: documento?.trim() || null,
          usuarioId: user.id,
          usuarioNome: user.name || user.email || 'Usuário',
        },
      })
    }

    return lote
  })

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      entity: 'LoteEstoque',
      entityId: novoLote.id,
      action: 'CREATE',
      diffAfter: JSON.stringify({
        codigoLote: novoLote.codigoLote,
        quantidade: novoLote.quantidade,
        deposito: novoLote.deposito.nome,
      }),
    },
  })

  return NextResponse.json(novoLote, { status: 201 })
}
