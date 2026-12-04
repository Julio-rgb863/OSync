import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/estoque/depositos — Lista depósitos com resumo de lotes e unidades
export async function GET() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const depositos = await prisma.deposito.findMany({
    where: { ativo: true },
    orderBy: [{ principal: 'desc' }, { nome: 'asc' }],
    include: {
      lotes: {
        where: { quantidade: { gt: 0 } },
        select: { quantidade: true, custoUnitario: true },
      },
    },
  })

  const resultado = depositos.map((d) => ({
    id: d.id,
    nome: d.nome,
    codigo: d.codigo,
    endereco: d.endereco,
    cidade: d.cidade,
    responsavel: d.responsavel,
    principal: d.principal,
    ativo: d.ativo,
    totalLotes: d.lotes.length,
    totalUnidades: d.lotes.reduce((acc, l) => acc + l.quantidade, 0),
    valorEmEstoque: d.lotes.reduce((acc, l) => acc + l.quantidade * l.custoUnitario, 0),
  }))

  return NextResponse.json(resultado)
}

// POST /api/estoque/depositos — Cria novo depósito
export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const user = session.user as any
  if (!['ADMIN', 'TECNICO'].includes(user.role)) {
    return NextResponse.json({ error: 'Sem permissão para criar depósitos' }, { status: 403 })
  }

  const body = await req.json()
  if (!body.nome?.trim() || !body.codigo?.trim()) {
    return NextResponse.json({ error: 'Nome e código do depósito são obrigatórios' }, { status: 400 })
  }

  const codigo = body.codigo.trim().toUpperCase()
  const existente = await prisma.deposito.findUnique({ where: { codigo } })
  if (existente) {
    return NextResponse.json({ error: 'Já existe um depósito com este código' }, { status: 409 })
  }

  if (body.principal) {
    await prisma.deposito.updateMany({ data: { principal: false } })
  }

  const novo = await prisma.deposito.create({
    data: {
      nome: body.nome.trim(),
      codigo,
      endereco: body.endereco?.trim() || null,
      cidade: body.cidade?.trim() || null,
      responsavel: body.responsavel?.trim() || null,
      principal: Boolean(body.principal),
    },
  })

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      entity: 'Deposito',
      entityId: novo.id,
      action: 'CREATE',
      diffAfter: JSON.stringify({ nome: novo.nome, codigo: novo.codigo }),
    },
  })

  return NextResponse.json(novo, { status: 201 })
}
