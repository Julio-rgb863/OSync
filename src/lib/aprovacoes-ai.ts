import { prisma } from '@/lib/prisma'

export interface AnaliseAprovacaoIA {
  recomendacaoIA: string
  scoreRiscoIA: number
}

/**
 * Analisa uma solicitação de aprovação consultando o caixa real e o histórico do ERP
 * para gerar um parecer objetivo e score de risco (0-100).
 */
export async function analisarAprovacaoComIA(params: {
  tipo: string
  valor: number
  titulo: string
  prioridade?: string
}): Promise<AnaliseAprovacaoIA> {
  const { tipo, valor, prioridade } = params

  const titulos = await prisma.tituloFinanceiro.findMany({
    where: { status: { in: ['PAGO', 'PENDENTE'] } },
    select: { tipo: true, status: true, valor: true },
  })

  const saldoRealizado = titulos
    .filter((t) => t.status === 'PAGO')
    .reduce((acc, t) => acc + (t.tipo === 'RECEITA' ? t.valor : -t.valor), 0)

  const despesasPendentes = titulos
    .filter((t) => t.status === 'PENDENTE' && t.tipo === 'DESPESA')
    .reduce((acc, t) => acc + t.valor, 0)

  const receitasPendentes = titulos
    .filter((t) => t.status === 'PENDENTE' && t.tipo === 'RECEITA')
    .reduce((acc, t) => acc + t.valor, 0)

  const saldoProjetado = saldoRealizado + receitasPendentes - despesasPendentes

  let score = 15
  const motivos: string[] = []

  if (tipo === 'COMPRA' || tipo === 'PAGAMENTO') {
    if (valor <= 0) {
      score = 10
      motivos.push('Solicitação sem impacto financeiro direto.')
    } else if (saldoRealizado > 0 && valor > saldoRealizado * 0.5) {
      score += 45
      motivos.push(
        `Valor representa ${((valor / saldoRealizado) * 100).toFixed(0)}% do saldo realizado atual (R$ ${saldoRealizado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}).`
      )
    } else if (saldoRealizado <= 0 && valor > 1000) {
      score += 55
      motivos.push('Caixa realizado atual não cobre integralmente o desembolso sem recebimentos previstos.')
    } else {
      motivos.push('Impacto compatível com a liquidez atual de caixa.')
    }

    if (saldoProjetado - valor < 0) {
      score += 20
      motivos.push('Atenção: aprovação pode pressionar o saldo projetado para faixa negativa.')
    }

    if (valor >= 10000) {
      score += 15
      motivos.push('Alçada elevada (>= R$ 10.000): recomenda-se dupla checagem de cotações.')
    }
  } else if (tipo === 'FERIAS') {
    score = 12
    const osAbertas = await prisma.ordemDeServico.count({
      where: { status: { in: ['ABERTA', 'EM_ANDAMENTO'] } },
    })
    if (osAbertas > 10) {
      score += 25
      motivos.push(`Há ${osAbertas} Ordens de Serviço ativas no momento; validar cobertura da escala técnica.`)
    } else {
      motivos.push(`Carga operacional controlada (${osAbertas} OS ativas). Aprovação recomendada.`)
    }
  } else if (tipo === 'CONTRATO') {
    score = valor >= 5000 ? 30 : 18
    motivos.push('Validar cláusulas de reajuste, SLA e vigência antes da assinatura definitiva.')
  }

  if (prioridade === 'CRITICA') {
    score = Math.min(95, score + 10)
    motivos.push('Marcada como prioridade crítica.')
  }

  score = Math.max(5, Math.min(95, score))

  const veredito =
    score <= 30
      ? 'Recomendação: APROVAR'
      : score <= 60
      ? 'Recomendação: REVISAR CONDIÇÕES'
      : 'Recomendação: CAUTELA / VALIDAR CAIXA'

  return {
    scoreRiscoIA: score,
    recomendacaoIA: `${veredito}. ${motivos.join(' ')}`,
  }
}
