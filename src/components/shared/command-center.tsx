'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, Sparkles, LayoutDashboard, FileText, DollarSign,
  Truck, Package, Users, Monitor, UserCog, Settings,
  PlusCircle, ArrowRight, CornerDownLeft, Command,
  TrendingUp, AlertCircle, CheckCircle2, Loader2, CheckSquare, Warehouse,
} from 'lucide-react'
import { useCommandCenter } from '@/components/providers/command-center-provider'

interface CommandItem {
  id: string
  title: string
  subtitle?: string
  category: 'Ações Rápidas' | 'Módulos & Telas' | 'Inteligência Artificial'
  icon: React.ElementType
  action: () => void
  keywords?: string[]
}

export function CommandCenter() {
  const { isOpen, closeCommandCenter, openAiDrawer } = useCommandCenter()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResponse, setAiResponse] = useState<any | null>(null)
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setAiResponse(null)
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  const navigateTo = (path: string) => {
    closeCommandCenter()
    router.push(path)
  }

  const staticCommands: CommandItem[] = [
    // Ações Rápidas
    {
      id: 'act-nova-os',
      title: 'Criar Nova Ordem de Serviço',
      subtitle: 'Abertura rápida com vínculo ao cliente e monday.com',
      category: 'Ações Rápidas',
      icon: PlusCircle,
      action: () => navigateTo('/ordens/nova'),
      keywords: ['nova os', 'abrir chamado', 'servico', 'criar ordem'],
    },
    {
      id: 'act-novo-financeiro',
      title: 'Novo Lançamento Financeiro',
      subtitle: 'Registrar receita ou provisão de despesa',
      category: 'Ações Rápidas',
      icon: DollarSign,
      action: () => navigateTo('/financeiro'),
      keywords: ['pagamento', 'recebimento', 'nota', 'despesa', 'receita', 'titulo'],
    },
    {
      id: 'act-novo-fornecedor',
      title: 'Cadastrar Novo Fornecedor',
      subtitle: 'Homologar parceiro de suprimentos e peças',
      category: 'Ações Rápidas',
      icon: Truck,
      action: () => navigateTo('/fornecedores'),
      keywords: ['novo fornecedor', 'parceiro', 'suprimentos', 'compras'],
    },
    {
      id: 'act-novo-cliente',
      title: 'Cadastrar Novo Cliente',
      subtitle: 'Adicionar pessoa física ou jurídica à base',
      category: 'Ações Rápidas',
      icon: Users,
      action: () => navigateTo('/clientes/novo'),
      keywords: ['cliente', 'lead', 'empresa', 'prospect'],
    },
    {
      id: 'act-novo-equipamento',
      title: 'Cadastrar Equipamento',
      subtitle: 'Registrar máquina ou equipamento para manutenção',
      category: 'Ações Rápidas',
      icon: Monitor,
      action: () => navigateTo('/equipamentos/novo'),
      keywords: ['maquina', 'hardware', 'dispositivo', 'ativo'],
    },

    // Módulos & Telas
    {
      id: 'nav-dashboard',
      title: 'Dashboard Executivo & BI',
      subtitle: 'Visão geral de faturamento, SLA e métricas',
      category: 'Módulos & Telas',
      icon: LayoutDashboard,
      action: () => navigateTo('/dashboard'),
      keywords: ['bi', 'resumo', 'painel', 'graficos', 'indicadores'],
    },
    {
      id: 'nav-financeiro',
      title: 'Gestão Financeira & DRE',
      subtitle: 'Contas a pagar, receber e conciliação de caixa',
      category: 'Módulos & Telas',
      icon: DollarSign,
      action: () => navigateTo('/financeiro'),
      keywords: ['caixa', 'banco', 'dre', 'faturamento', 'dinheiro'],
    },
    {
      id: 'nav-aprovacoes',
      title: 'Motor de Aprovações (Workflow)',
      subtitle: 'Compras, pagamentos, férias e contratos pendentes com IA',
      category: 'Módulos & Telas',
      icon: CheckSquare,
      action: () => navigateTo('/aprovacoes'),
      keywords: ['aprovar', 'aprovacoes', 'workflow', 'alcada', 'ferias', 'contrato'],
    },
    {
      id: 'nav-estoque',
      title: 'Estoque Multi-depósito & Lotes',
      subtitle: 'Almoxarifados, validade, transferências e Curva ABC',
      category: 'Módulos & Telas',
      icon: Warehouse,
      action: () => navigateTo('/estoque'),
      keywords: ['deposito', 'almoxarifado', 'lote', 'validade', 'curva abc', 'transferencia'],
    },
    {
      id: 'nav-ordens',
      title: 'Ordens de Serviço (OS)',
      subtitle: 'Acompanhamento do ciclo de vida das ordens operacionais',
      category: 'Módulos & Telas',
      icon: FileText,
      action: () => navigateTo('/ordens'),
      keywords: ['manutencao', 'tecnico', 'execucao', 'reparo'],
    },
    {
      id: 'nav-fornecedores',
      title: 'Fornecedores & Cadeia de Suprimentos',
      subtitle: 'Avaliação de SLA, cotações e prazos de entrega',
      category: 'Módulos & Telas',
      icon: Truck,
      action: () => navigateTo('/fornecedores'),
      keywords: ['compras', 'materiais', 'lead time'],
    },
    {
      id: 'nav-pecas',
      title: 'Peças & Almoxarifado',
      subtitle: 'Controle de estoque mínimo e reposições',
      category: 'Módulos & Telas',
      icon: Package,
      action: () => navigateTo('/pecas'),
      keywords: ['estoque', 'inventario', 'componentes', 'saldo'],
    },
    {
      id: 'nav-clientes',
      title: 'Clientes & Carteira CRM',
      subtitle: 'Relacionamento, histórico e ordens por conta',
      category: 'Módulos & Telas',
      icon: Users,
      action: () => navigateTo('/clientes'),
      keywords: ['crm', 'contatos', 'empresas'],
    },
    {
      id: 'nav-equipamentos',
      title: 'Equipamentos & Ativos',
      subtitle: 'Parque de máquinas atendidas e laudos',
      category: 'Módulos & Telas',
      icon: Monitor,
      action: () => navigateTo('/equipamentos'),
      keywords: ['patrimonio', 'ativos'],
    },
    {
      id: 'nav-usuarios',
      title: 'Usuários & Permissões RBAC',
      subtitle: 'Controle de acesso granular e auditoria',
      category: 'Módulos & Telas',
      icon: UserCog,
      action: () => navigateTo('/usuarios'),
      keywords: ['equipe', 'cargos', 'admin', 'seguranca'],
    },
    {
      id: 'nav-configuracoes',
      title: 'Configurações & Integrações',
      subtitle: 'Conexão com monday.com, notificações e tokens',
      category: 'Módulos & Telas',
      icon: Settings,
      action: () => navigateTo('/configuracoes'),
      keywords: ['monday', 'api', 'integracao', 'preferencias'],
    },
  ]

  // Filter commands by query
  const filteredCommands = staticCommands.filter((c) => {
    if (!query) return true
    const q = query.toLowerCase()
    return (
      c.title.toLowerCase().includes(q) ||
      (c.subtitle && c.subtitle.toLowerCase().includes(q)) ||
      c.keywords?.some((k) => k.toLowerCase().includes(q))
    )
  })

  // Check if input looks like natural language query for AI
  const isAiQuery =
    query.trim().length > 3 &&
    (query.includes(' ') ||
      ['quanto', 'quem', 'qual', 'mostrar', 'resumo', 'relatorio', 'como', 'risco', 'fatur'].some(
        (word) => query.toLowerCase().includes(word)
      ))

  // Handle AI Consultation
  async function triggerAiConsultation() {
    if (!query.trim()) return
    setAiLoading(true)
    setAiResponse(null)

    try {
      const res = await fetch('/api/ai/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() }),
      })

      if (res.ok) {
        const data = await res.json()
        setAiResponse(data)
      }
    } catch (e) {
      console.error(e)
    } finally {
      setAiLoading(false)
    }
  }

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) =>
        prev < filteredCommands.length - 1 ? prev + 1 : 0
      )
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredCommands.length - 1
      )
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (isAiQuery && !aiResponse) {
        triggerAiConsultation()
      } else if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex].action()
      }
    }
  }

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeCommandCenter}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        />

        {/* Command Center Palette Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -10 }}
          transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-2xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden z-10 flex flex-col"
        >
          {/* Search Header Bar */}
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-border bg-background/80 backdrop-blur-xs">
            <Search className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setSelectedIndex(0)
                setAiResponse(null)
              }}
              onKeyDown={handleKeyDown}
              placeholder="Digite um comando, navegue ou pergunte algo à IA... (ex: 'Quanto faturamos?')"
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
            />
            {isAiQuery && (
              <button
                onClick={triggerAiConsultation}
                disabled={aiLoading}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors cursor-pointer"
              >
                {aiLoading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                <span>Perguntar à IA</span>
                <kbd className="text-[10px] font-mono border border-primary/30 rounded px-1">↵</kbd>
              </button>
            )}
          </div>

          {/* AI Response Card (If generated) */}
          {aiResponse && (
            <div className="p-4 bg-primary/5 border-b border-primary/20 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-primary font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{aiResponse.headline}</span>
                </div>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-primary/10 text-primary border border-primary/20 uppercase">
                  OSync AI Engine
                </span>
              </div>
              <p className="text-foreground leading-relaxed">{aiResponse.summary}</p>
              {aiResponse.metrics && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {aiResponse.metrics.map((m: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-2 rounded bg-background/80 border border-border"
                    >
                      <div className="text-[10px] text-muted-foreground">{m.label}</div>
                      <div
                        className={`text-xs font-semibold font-mono mt-0.5 ${
                          m.positive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-foreground'
                        }`}
                      >
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {aiResponse.actionUrl && (
                <div className="pt-1 flex justify-end">
                  <button
                    onClick={() => navigateTo(aiResponse.actionUrl)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                  >
                    <span>{aiResponse.actionLabel || 'Acessar tela'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Commands List */}
          <div className="max-h-80 overflow-y-auto p-2 divide-y divide-border/40 space-y-1">
            {filteredCommands.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                <Command className="w-8 h-8 mx-auto mb-2 text-muted-foreground/40" />
                <p className="font-medium text-foreground">Nenhum comando correspondente encontrado.</p>
                <p className="mt-1">Pressione Enter para consultar o assistente de IA empresarial.</p>
              </div>
            ) : (
              filteredCommands.map((cmd, index) => {
                const isSelected = index === selectedIndex
                const Icon = cmd.icon

                return (
                  <div
                    key={cmd.id}
                    onClick={cmd.action}
                    onMouseEnter={() => setSelectedIndex(index)}
                    className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary text-white shadow-subtle'
                        : 'text-foreground hover:bg-muted/80'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 border ${
                          isSelected
                            ? 'bg-white/10 border-white/20 text-white'
                            : 'bg-muted border-border text-muted-foreground'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium truncate tracking-[-0.01em]">
                          {cmd.title}
                        </div>
                        {cmd.subtitle && (
                          <div
                            className={`text-[11px] truncate ${
                              isSelected ? 'text-white/80' : 'text-muted-foreground'
                            }`}
                          >
                            {cmd.subtitle}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider ${
                          isSelected
                            ? 'bg-white/20 text-white'
                            : 'bg-muted text-muted-foreground border border-border'
                        }`}
                      >
                        {cmd.category}
                      </span>
                      {isSelected && (
                        <CornerDownLeft className="w-3.5 h-3.5 text-white/90" />
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Footer Bar with Keyboard Shortcuts */}
          <div className="px-4 py-2 border-t border-border bg-muted/40 flex items-center justify-between text-[11px] text-muted-foreground">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-background border border-border font-mono text-[10px]">
                  ↑
                </kbd>
                <kbd className="px-1 py-0.5 rounded bg-background border border-border font-mono text-[10px]">
                  ↓
                </kbd>
                <span>Navegar</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-background border border-border font-mono text-[10px]">
                  ↵
                </kbd>
                <span>Executar</span>
              </span>
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.5 rounded bg-background border border-border font-mono text-[10px]">
                  esc
                </kbd>
                <span>Fechar</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-primary font-medium">
              <Sparkles className="w-3 h-3" />
              <span>OSync Intelligent Engine</span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
