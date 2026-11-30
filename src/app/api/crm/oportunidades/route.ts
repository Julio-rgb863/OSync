import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/crm/oportunidades — Lista oportunidades com clientes e leads
export async function GET(req: Request) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const oportunidades = await prisma.oportunidade.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      cliente: { select: { id: true, nome: true, email: true, telefone: true } },
      lead: { select: { id: true, nome: true, empresa: true } },
    },
  })

  // Métricas do Pipeline
  const totalPipeline = oportunidades
    .filter((o) => o.estagio !== 'PERDIDO')
    .reduce((acc, o) => acc + o.valor, 0)

  const totalPonderado = oportunidades
    .filter((o) => o.estagio !== 'PERDIDO' && o.estagio !== 'GANHO')
    .reduce((acc, o) => acc + (o.valor * o.probabilidade) / 100, 0)

  const ganhas = oportunidades.filter((o) => o.estagio === 'GANHO').length
  const totalFinalizadas = oportunidades.filter((o) => o.estagio === 'GANHO' || o.estagio === 'PERDIDO').length
  const taxaConversao = totalFinalizadas > 0 ? ((ganhas / totalFinalizadas) * 100).toFixed(1) : '100'

  return NextResponse.json({
    oportunidades,
    resumo: {
      totalPipeline,
      totalPonderado,
      ativas: oportunidades.filter((o) => o.estagio !== 'GANHO' && o.estagio !== 'PERDIDO').length,
      ganhas,
      taxaConversao: `${taxaConversao}%`,
    },
  })
}

// POST /api/crm/oportunidades — Cria nova oportunidade no funil
export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const body = await req.json()
  const userId = (session.user as any).id

  if (!body.titulo?.trim()) {
    return NextResponse.json({ error: 'Título da oportunidade é obrigatório' }, { status: 400 })
  }

  const nova = await prisma.oportunidade.create({
    data: {
      titulo: body.titulo.trim(),
      clienteId: body.clienteId || null,
      leadId: body.leadId || null,
      estagio: body.estagio || 'PROSPECCAO',
      valor: Number(body.valor) || 0,
      probabilidade: Number(body.probabilidade) || 50,
      previsaoFechamento: body.previsaoFechamento ? new Date(body.previsaoFechamento) : null,
      motivoPerda: body.motivoPerda || null,
    },
    include: {
      cliente: { select: { id: true, nome: true } },
      lead: { select: { id: true, nome: true } },
    },
  })

  // Trilha de Auditoria
  await prisma.auditLog.create({
    data: {
      userId,
      entity: 'Oportunidade',
      entityId: nova.id,
      action: 'CREATE',
      diffAfter: JSON.stringify({
        titulo: nova.titulo,
        valor: nova.valor,
        estagio: nova.estagio,
      }),
    },
  })

  // Se vinculada a um cliente, registrar na linha do tempo dele
  if (nova.clienteId) {
    await prisma.timelineEvento.create({
      data: {
        clienteId: nova.clienteId,
        tipo: 'ORCAMENTO',
        titulo: `Nova Oportunidade Criada: ${nova.titulo}`,
        descricao: `Valor previsto: R$ ${nova.valor.toFixed(2)} — Estágio: ${nova.estagio}`,
      },
    })
  }

  return NextResponse.json(nova, { status: 201 })
}
