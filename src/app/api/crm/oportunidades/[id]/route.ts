import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

type Params = { params: Promise<{ id: string }> }

// PATCH /api/crm/oportunidades/[id] — Mover estágio no Kanban ou atualizar valores
export async function PATCH(req: Request, { params }: Params) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const userId = (session.user as any).id

  const anterior = await prisma.oportunidade.findUnique({ where: { id } })
  if (!anterior) return NextResponse.json({ error: 'Oportunidade não encontrada' }, { status: 404 })

  const data: any = { ...body }
  if (body.valor !== undefined) data.valor = Number(body.valor)
  if (body.probabilidade !== undefined) data.probabilidade = Number(body.probabilidade)
  if (body.previsaoFechamento !== undefined) {
    data.previsaoFechamento = body.previsaoFechamento ? new Date(body.previsaoFechamento) : null
  }

  const atualizada = await prisma.oportunidade.update({
    where: { id },
    data,
    include: {
      cliente: { select: { id: true, nome: true } },
      lead: { select: { id: true, nome: true } },
    },
  })

  // Se mudou de estágio e tem cliente, logar na timeline do cliente
  if (body.estagio && body.estagio !== anterior.estagio && atualizada.clienteId) {
    await prisma.timelineEvento.create({
      data: {
        clienteId: atualizada.clienteId,
        tipo: body.estagio === 'GANHO' ? 'VENDA' : 'ORCAMENTO',
        titulo: `Avanço no Pipeline: ${atualizada.titulo}`,
        descricao: `Estágio avançou de ${anterior.estagio} para ${body.estagio}`,
      },
    })
  }

  // Trilha de auditoria
  await prisma.auditLog.create({
    data: {
      userId,
      entity: 'Oportunidade',
      entityId: id,
      action: 'UPDATE',
      diffBefore: JSON.stringify({ estagio: anterior.estagio, valor: anterior.valor }),
      diffAfter: JSON.stringify({ estagio: atualizada.estagio, valor: atualizada.valor }),
    },
  })

  return NextResponse.json(atualizada)
}

// DELETE /api/crm/oportunidades/[id]
export async function DELETE(_req: Request, { params }: Params) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { id } = await params
  const userId = (session.user as any).id

  await prisma.oportunidade.delete({ where: { id } })

  await prisma.auditLog.create({
    data: {
      userId,
      entity: 'Oportunidade',
      entityId: id,
      action: 'DELETE',
    },
  })

  return NextResponse.json({ ok: true })
}
