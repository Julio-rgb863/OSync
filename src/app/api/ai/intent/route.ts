import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { formatCurrency } from '@/lib/utils'

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })
  }

  const { query } = await req.json()
  if (!query || typeof query !== 'string') {
    return NextResponse.json({ error: 'Consulta inválida' }, { status: 400 })
  }

  const q = query.trim().toLowerCase()

  // Buscar dados consolidados do ERP para alimentar o assistente
  const [
    totalClientes,
    totalFornecedores,
    pecasCriticas,
    titulos,
    ordensAbertas,
    totalOrdens,
    aprovacoesPendentes,
  ] = await Promise.all([
    prisma.cliente.count({ where: { ativo: true } }),
    prisma.fornecedor.count({ where: { ativo: true } }),
    prisma.peca.findMany({
      where: { ativo: true },
      select: { nome: true, quantidade: true, estoqueMinimo: true },
    }),
    prisma.tituloFinanceiro.findMany(),
    prisma.ordemDeServico.count({
      where: { status: { in: ['ABERTA', 'EM_ANDAMENTO', 'AGUARDANDO_PECA'] } },
    }),
    prisma.ordemDeServico.count(),
    prisma.aprovacao.findMany({
      where: { status: { in: ['PENDENTE', 'EM_ANALISE'] } },
      select: { valor: true, scoreRiscoIA: true },
    }),
  ])

  // Cálculos financeiros
  const receitasPagas = titulos
    .filter((t) => t.tipo === 'RECEITA' && t.status === 'PAGO')
    .reduce((acc, t) => acc + t.valor, 0)

  const aReceber = titulos
    .filter((t) => t.tipo === 'RECEITA' && t.status === 'PENDENTE')
    .reduce((acc, t) => acc + t.valor, 0)

  const despesasPagas = titulos
    .filter((t) => t.tipo === 'DESPESA' && t.status === 'PAGO')
    .reduce((acc, t) => acc + t.valor, 0)

  const aPagar = titulos
    .filter((t) => t.tipo === 'DESPESA' && t.status === 'PENDENTE')
    .reduce((acc, t) => acc + t.valor, 0)

  const saldoLiquido = receitasPagas - despesasPagas
  const saldoProjetado = saldoLiquido + (aReceber - aPagar)

  const itensAbaixoEstoque = pecasCriticas.filter((p) => p.quantidade <= p.estoqueMinimo)

  // Motor de Inteligência de Intenção (NLP / Keyword Matcher Inteligente)
  
  // 1. Faturamento / Receitas / Finanças
  if (
    q.includes('fatur') ||
    q.includes('receit') ||
    q.includes('ganh') ||
    q.includes('vendas') ||
    q.includes('financeir') ||
    q.includes('dre') ||
    q.includes('fluxo')
  ) {
    return NextResponse.json({
      intent: 'FINANCIAL_INSIGHT',
      headline: 'Posição Financeira & Faturamento',
      summary: `O faturamento realizado é de ${formatCurrency(receitasPagas)}, com ${formatCurrency(aReceber)} a receber e ${formatCurrency(aPagar)} a pagar. O saldo líquido atual é de ${formatCurrency(saldoLiquido)} (projetado: ${formatCurrency(saldoProjetado)}).`,
      actionUrl: '/financeiro',
      actionLabel: 'Abrir Gestão Financeira',
      metrics: [
        { label: 'Receitas', value: formatCurrency(receitasPagas), positive: true },
        { label: 'A Pagar', value: formatCurrency(aPagar), positive: false },
        { label: 'Saldo Líquido', value: formatCurrency(saldoLiquido), positive: saldoLiquido >= 0 },
      ],
    })
  }

  // 2. Inadimplência / Quem está devendo / Contas a receber
  if (q.includes('devend') || q.includes('inadimpl') || q.includes('receber') || q.includes('cobran')) {
    const pendentes = titulos.filter((t) => t.tipo === 'RECEITA' && t.status === 'PENDENTE')
    return NextResponse.json({
      intent: 'RECEIVABLES_INSIGHT',
      headline: 'Contas a Receber & Pendências',
      summary: `Existem ${pendentes.length} títulos de receita pendentes totalizando ${formatCurrency(aReceber)}.`,
      actionUrl: '/financeiro?tipo=RECEITA&status=PENDENTE',
      actionLabel: 'Ver Títulos a Receber',
      metrics: [
        { label: 'Total a Receber', value: formatCurrency(aReceber), positive: true },
        { label: 'Títulos Pendentes', value: String(pendentes.length), positive: pendentes.length === 0 },
      ],
    })
  }

  // 3. Contas a Pagar / Despesas
  if (q.includes('pagar') || q.includes('despes') || q.includes('custo') || q.includes('contas')) {
    const pendentes = titulos.filter((t) => t.tipo === 'DESPESA' && t.status === 'PENDENTE')
    return NextResponse.json({
      intent: 'PAYABLES_INSIGHT',
      headline: 'Contas a Pagar & Obrigações',
      summary: `Sua empresa possui ${pendentes.length} contas a pagar com status pendente, somando ${formatCurrency(aPagar)}. Total já liquidado no ciclo: ${formatCurrency(despesasPagas)}.`,
      actionUrl: '/financeiro?tipo=DESPESA&status=PENDENTE',
      actionLabel: 'Ver Contas a Pagar',
      metrics: [
        { label: 'A Pagar', value: formatCurrency(aPagar), positive: false },
        { label: 'Total Pago', value: formatCurrency(despesasPagas), positive: true },
      ],
    })
  }

  // 4. Estoque / Peças / Falta de material
  if (q.includes('estoqu') || q.includes('peça') || q.includes('material') || q.includes('falta')) {
    const qtdCritica = itensAbaixoEstoque.length
    const nomes = itensAbaixoEstoque.map((p) => p.nome).slice(0, 3).join(', ')
    return NextResponse.json({
      intent: 'INVENTORY_INSIGHT',
      headline: 'Status do Estoque & Suprimentos',
      summary:
        qtdCritica > 0
          ? `Atenção: Há ${qtdCritica} peças em nível crítico ou esgotadas (${nomes}${itensAbaixoEstoque.length > 3 ? '...' : ''}). Sugerimos emitir pedido de cotação para reposição imediata.`
          : `O estoque está regular! Todas as ${pecasCriticas.length} peças cadastradas estão dentro do nível de segurança operacional.`,
      actionUrl: '/pecas',
      actionLabel: 'Gerenciar Estoque',
      metrics: [
        { label: 'Total de Itens', value: String(pecasCriticas.length), positive: true },
        { label: 'Itens Críticos', value: String(qtdCritica), positive: qtdCritica === 0 },
      ],
    })
  }

  // 5. Ordens de Serviço / Chamados / Produção
  if (q.includes('ordem') || q.includes('os') || q.includes('serviç') || q.includes('chamad')) {
    return NextResponse.json({
      intent: 'SERVICE_ORDERS_INSIGHT',
      headline: 'Operação de Ordens de Serviço',
      summary: `Você possui ${ordensAbertas} ordens de serviço ativas em execução ou aguardando peças de um total de ${totalOrdens} OS registradas no histórico.`,
      actionUrl: '/ordens',
      actionLabel: 'Acessar Ordens de Serviço',
      metrics: [
        { label: 'OS em Andamento', value: String(ordensAbertas), positive: ordensAbertas < 10 },
        { label: 'Total Histórico', value: String(totalOrdens), positive: true },
      ],
    })
  }

  // 6. Fornecedores / Compras / Cotações
  if (q.includes('fornecedor') || q.includes('compra') || q.includes('cotaç') || q.includes('supriment')) {
    return NextResponse.json({
      intent: 'SUPPLIERS_INSIGHT',
      headline: 'Cadeia de Suprimentos & Fornecedores',
      summary: `Sua base conta com ${totalFornecedores} fornecedores homologados ativos para atendimento de peças, componentes e serviços especializados.`,
      actionUrl: '/fornecedores',
      actionLabel: 'Ver Fornecedores',
      metrics: [
        { label: 'Fornecedores Ativos', value: String(totalFornecedores), positive: true },
      ],
    })
  }

  // 7. Clientes / CRM / Base comercial
  if (q.includes('client') || q.includes('crm') || q.includes('lead') || q.includes('prospect')) {
    return NextResponse.json({
      intent: 'CLIENTS_INSIGHT',
      headline: 'Base de Clientes & CRM',
      summary: `Atualmente existem ${totalClientes} clientes corporativos cadastrados com contratos e histórico de ordens no OSync ERP.`,
      actionUrl: '/clientes',
      actionLabel: 'Abrir Carteira de Clientes',
      metrics: [
        { label: 'Clientes Ativos', value: String(totalClientes), positive: true },
      ],
    })
  }

  // 7.5. Aprovações / Workflow / Alçadas
  if (q.includes('aprov') || q.includes('workflow') || q.includes('alçad') || q.includes('pendên') || q.includes('penden')) {
    const valorTotalPendente = aprovacoesPendentes.reduce((acc, a) => acc + a.valor, 0)
    return NextResponse.json({
      intent: 'APPROVALS_INSIGHT',
      headline: 'Motor de Aprovações & Workflow',
      summary:
        aprovacoesPendentes.length > 0
          ? `Existem ${aprovacoesPendentes.length} solicitações aguardando decisão, totalizando ${formatCurrency(valorTotalPendente)} em análise.`
          : 'Não há solicitações de aprovação pendentes no momento. Tudo em dia.',
      actionUrl: '/aprovacoes',
      actionLabel: 'Abrir Motor de Aprovações',
      metrics: [
        { label: 'Pendentes', value: String(aprovacoesPendentes.length), positive: aprovacoesPendentes.length === 0 },
        { label: 'Valor em Análise', value: formatCurrency(valorTotalPendente), positive: true },
      ],
    })
  }

  // 8. Resposta Genérica / Assistente Inteligente Multiuso
  return NextResponse.json({
    intent: 'GENERAL_ASSISTANT',
    headline: 'Assistente Empresarial OSync AI',
    summary: `Analisei sua consulta "${query}". Posso fornecer dados em tempo real sobre finanças, estoques, clientes, fornecedores e ordens operacionais.`,
    actionUrl: '/dashboard',
    actionLabel: 'Ir para Dashboard Executivo',
    metrics: [
      { label: 'Faturamento', value: formatCurrency(receitasPagas), positive: true },
      { label: 'OS Ativas', value: String(ordensAbertas), positive: true },
      { label: 'Itens Críticos', value: String(itensAbaixoEstoque.length), positive: itensAbaixoEstoque.length === 0 },
    ],
  })
}
