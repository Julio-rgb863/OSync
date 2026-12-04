import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/estoque/movimentacoes — Histórico de entradas, saídas e transferências
export async function GET() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const movimentacoes = await prisma.movimentacaoEstoque.findMany({
    take: 50,
    orderBy: { createdAt: 'desc' },
    include: {
      peca: { select: { id: true, nome: true, codigo: true } },
      depositoOrigem: { select: { id: true, nome: true, codigo: true } },
      depositoDestino: { select: { id: true, nome: true, codigo: true } },
    },
  })

  return NextResponse.json(movimentacoes)
}

// POST /api/estoque/movimentacoes — Executa ENTRADA, SAIDA ou TRANSFERENCIA
export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const user = session.user as any
  if (!['ADMIN', 'TECNICO'].includes(user.role)) {
    return NextResponse.json({ error: 'Sem permissão para movimentar estoque' }, { status: 403 })
  }

  const body = await req.json()
  const { tipo, pecaId, loteId, depositoOrigemId, depositoDestinoId, quantidade, motivo, documento } = body
  const qtd = Number(quantidade) || 0

  if (!pecaId || qtd <= 0 || !['ENTRADA', 'SAIDA', 'TRANSFERENCIA'].includes(tipo)) {
    return NextResponse.json({ error: 'Dados de movimentação inválidos' }, { status: 400 })
  }

  if (tipo === 'TRANSFERENCIA' && (!depositoOrigemId || !depositoDestinoId || depositoOrigemId === depositoDestinoId)) {
    return NextResponse.json({ error: 'Selecione depósitos de origem e destino diferentes' }, { status: 400 })
  }

  try {
    const mov = await prisma.$transaction(async (tx) => {
      if (tipo === 'ENTRADA') {
        if (loteId) {
          await tx.loteEstoque.update({
            where: { id: loteId },
            data: { quantidade: { increment: qtd }, status: 'ATIVO' },
          })
        }
        await tx.peca.update({
          where: { id: pecaId },
          data: { quantidade: { increment: qtd } },
        })
      } else if (tipo === 'SAIDA') {
        const peca = await tx.peca.findUnique({ where: { id: pecaId } })
        if (!peca || peca.quantidade < qtd) {
          throw new Error('Saldo insuficiente na peça para realizar saída')
        }
        if (loteId) {
          const lote = await tx.loteEstoque.findUnique({ where: { id: loteId } })
          if (!lote || lote.quantidade < qtd) {
            throw new Error('Saldo insuficiente no lote selecionado')
          }
          const novaQtdLote = lote.quantidade - qtd
          await tx.loteEstoque.update({
            where: { id: loteId },
            data: {
              quantidade: novaQtdLote,
              status: novaQtdLote === 0 ? 'ESGOTADO' : lote.status,
            },
          })
        }
        await tx.peca.update({
          where: { id: pecaId },
          data: { quantidade: { decrement: qtd } },
        })
      } else if (tipo === 'TRANSFERENCIA') {
        if (loteId) {
          const loteOrigem = await tx.loteEstoque.findUnique({ where: { id: loteId } })
          if (!loteOrigem || loteOrigem.quantidade < qtd) {
            throw new Error('Saldo insuficiente no lote de origem para transferência')
          }
          const restante = loteOrigem.quantidade - qtd
          await tx.loteEstoque.update({
            where: { id: loteId },
            data: {
              quantidade: restante,
              status: restante === 0 ? 'ESGOTADO' : loteOrigem.status,
            },
          })

          // Cria ou soma no lote equivalente no depósito destino
          const loteDestinoExistente = await tx.loteEstoque.findFirst({
            where: {
              pecaId,
              depositoId: depositoDestinoId,
              codigoLote: loteOrigem.codigoLote,
            },
          })

          if (loteDestinoExistente) {
            await tx.loteEstoque.update({
              where: { id: loteDestinoExistente.id },
              data: { quantidade: { increment: qtd }, status: 'ATIVO' },
            })
          } else {
            await tx.loteEstoque.create({
              data: {
                pecaId,
                depositoId: depositoDestinoId,
                codigoLote: loteOrigem.codigoLote,
                quantidade: qtd,
                custoUnitario: loteOrigem.custoUnitario,
                dataFabricacao: loteOrigem.dataFabricacao,
                dataValidade: loteOrigem.dataValidade,
                status: 'ATIVO',
              },
            })
          }
        }
      }

      return tx.movimentacaoEstoque.create({
        data: {
          pecaId,
          loteId: loteId || null,
          tipo,
          quantidade: qtd,
          depositoOrigemId: depositoOrigemId || null,
          depositoDestinoId: depositoDestinoId || null,
          motivo: motivo?.trim() || null,
          documento: documento?.trim() || null,
          usuarioId: user.id,
          usuarioNome: user.name || user.email || 'Usuário',
        },
        include: {
          peca: { select: { id: true, nome: true, codigo: true } },
          depositoOrigem: { select: { id: true, nome: true, codigo: true } },
          depositoDestino: { select: { id: true, nome: true, codigo: true } },
        },
      })
    })

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        entity: 'MovimentacaoEstoque',
        entityId: mov.id,
        action: 'CREATE',
        diffAfter: JSON.stringify({
          tipo: mov.tipo,
          peca: mov.peca.nome,
          quantidade: mov.quantidade,
        }),
      },
    })

    return NextResponse.json(mov, { status: 201 })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Erro ao movimentar estoque' }, { status: 400 })
  }
}
