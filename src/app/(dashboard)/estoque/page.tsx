import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { EstoqueClient } from '@/components/estoque/estoque-client'

export default async function EstoquePage() {
  const session = await auth()
  const role = ((session?.user as any)?.role as string) || 'ATENDENTE'
  const podeEditar = role === 'ADMIN' || role === 'TECNICO'

  const [pecasDb, depositosDb, lotesDb, movimentacoesDb] = await Promise.all([
    prisma.peca.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' },
    }),
    prisma.deposito.findMany({
      where: { ativo: true },
      orderBy: [{ principal: 'desc' }, { nome: 'asc' }],
      include: {
        lotes: {
          where: { quantidade: { gt: 0 } },
          select: { quantidade: true, custoUnitario: true },
        },
      },
    }),
    prisma.loteEstoque.findMany({
      orderBy: [{ dataValidade: 'asc' }, { createdAt: 'desc' }],
      include: {
        peca: { select: { id: true, nome: true, codigo: true, curvaABC: true } },
        deposito: { select: { id: true, nome: true, codigo: true } },
      },
    }),
    prisma.movimentacaoEstoque.findMany({
      take: 40,
      orderBy: { createdAt: 'desc' },
      include: {
        peca: { select: { id: true, nome: true, codigo: true } },
        depositoOrigem: { select: { id: true, nome: true, codigo: true } },
        depositoDestino: { select: { id: true, nome: true, codigo: true } },
      },
    }),
  ])

  const pecas = pecasDb.map((p) => ({
    id: p.id,
    nome: p.nome,
    codigo: p.codigo,
    categoria: p.categoria,
    curvaABC: p.curvaABC,
    quantidade: p.quantidade,
    estoqueMinimo: p.estoqueMinimo,
    precoCompra: p.precoCompra,
    precoVenda: p.precoVenda,
  }))

  const depositos = depositosDb.map((d) => ({
    id: d.id,
    nome: d.nome,
    codigo: d.codigo,
    cidade: d.cidade,
    responsavel: d.responsavel,
    principal: d.principal,
    totalLotes: d.lotes.length,
    totalUnidades: d.lotes.reduce((acc, l) => acc + l.quantidade, 0),
    valorEmEstoque: d.lotes.reduce((acc, l) => acc + l.quantidade * l.custoUnitario, 0),
  }))

  const lotes = lotesDb.map((l) => ({
    id: l.id,
    pecaId: l.pecaId,
    depositoId: l.depositoId,
    codigoLote: l.codigoLote,
    quantidade: l.quantidade,
    custoUnitario: l.custoUnitario,
    dataValidade: l.dataValidade ? l.dataValidade.toISOString() : null,
    status: l.status,
    peca: l.peca,
    deposito: l.deposito,
  }))

  const movimentacoes = movimentacoesDb.map((m) => ({
    id: m.id,
    tipo: m.tipo,
    quantidade: m.quantidade,
    motivo: m.motivo,
    documento: m.documento,
    usuarioNome: m.usuarioNome,
    createdAt: m.createdAt.toISOString(),
    peca: m.peca,
    depositoOrigem: m.depositoOrigem,
    depositoDestino: m.depositoDestino,
  }))

  return (
    <EstoqueClient
      pecas={pecas}
      depositosIniciais={depositos}
      lotesIniciais={lotes}
      movimentacoesIniciais={movimentacoes}
      podeEditar={podeEditar}
    />
  )
}
