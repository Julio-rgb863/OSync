'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles, X, Send, Bot, User, ArrowRight,
  TrendingUp, AlertTriangle, Package, DollarSign,
  Loader2, RefreshCw,
} from 'lucide-react'
import { useCommandCenter } from '@/components/providers/command-center-provider'
import { useRouter } from 'next/navigation'

interface Message {
  id: string
  sender: 'user' | 'assistant'
  text: string
  metrics?: { label: string; value: string; positive: boolean }[]
  actionUrl?: string
  actionLabel?: string
  timestamp: string
}

const PROMPT_SUGGESTIONS = [
  'Quanto faturamos este mês?',
  'Quem está devendo ou com título pendente?',
  'Quais peças estão com estoque baixo?',
  'Quantas ordens de serviço estão em andamento?',
  'Qual o resumo da nossa base de fornecedores?',
]

export function AiCopilotDrawer() {
  const { isAiDrawerOpen, closeAiDrawer } = useCommandCenter()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Olá! Sou o Assistente Inteligente do OSync ERP. Posso analisar em tempo real dados de faturamento, fluxo de caixa, inadimplência, estoque e prazos de fornecedores. Como posso ajudar agora?',
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage(textToSend?: string) {
    const text = textToSend || input
    if (!text.trim() || loading) return

    const userMsg: Message = {
      id: String(Date.now()),
      sender: 'user',
      text: text.trim(),
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: text.trim() }),
      })

      if (res.ok) {
        const data = await res.json()
        const aiMsg: Message = {
          id: String(Date.now() + 1),
          sender: 'assistant',
          text: data.summary,
          metrics: data.metrics,
          actionUrl: data.actionUrl,
          actionLabel: data.actionLabel,
          timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        }
        setMessages((prev) => [...prev, aiMsg])
      } else {
        throw new Error('Falha na resposta do assistente')
      }
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          sender: 'assistant',
          text: 'Desculpe, ocorreu uma instabilidade momentânea ao processar os dados do ERP. Por favor, tente novamente.',
          timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  if (!isAiDrawerOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeAiDrawer}
          className="absolute inset-0 bg-black/40 backdrop-blur-xs"
        />

        {/* Slide-over Drawer Panel */}
        <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-screen max-w-md bg-card border-l border-border shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-border bg-background">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-foreground">OSync AI Copilot</h3>
                  <p className="text-[10px] text-muted-foreground">Assistente Empresarial Inteligente</p>
                </div>
              </div>

              <button
                onClick={closeAiDrawer}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Conversation Log */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {m.sender === 'assistant' && (
                    <div className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center flex-shrink-0 mt-0.5 border border-primary/20">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div className={`max-w-[85%] space-y-2`}>
                    <div
                      className={`p-3 rounded-xl text-xs leading-relaxed ${
                        m.sender === 'user'
                          ? 'bg-primary text-white rounded-br-xs'
                          : 'bg-muted/70 text-foreground border border-border rounded-bl-xs'
                      }`}
                    >
                      <p>{m.text}</p>

                      {/* Metrics Card */}
                      {m.metrics && m.metrics.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 mt-3 pt-2 border-t border-border/40">
                          {m.metrics.map((metric, idx) => (
                            <div
                              key={idx}
                              className="p-2 rounded-lg bg-background/90 border border-border"
                            >
                              <div className="text-[10px] text-muted-foreground">{metric.label}</div>
                              <div
                                className={`text-xs font-semibold font-mono mt-0.5 ${
                                  metric.positive
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-foreground'
                                }`}
                              >
                                {metric.value}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Direct Action Link */}
                      {m.actionUrl && (
                        <div className="pt-2">
                          <button
                            onClick={() => {
                              closeAiDrawer()
                              router.push(m.actionUrl!)
                            }}
                            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary hover:underline cursor-pointer"
                          >
                            <span>{m.actionLabel || 'Acessar no ERP'}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div
                      className={`text-[9px] text-muted-foreground px-1 ${
                        m.sender === 'user' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {m.timestamp}
                    </div>
                  </div>

                  {m.sender === 'user' && (
                    <div className="w-6 h-6 rounded-md bg-muted text-foreground flex items-center justify-center flex-shrink-0 mt-0.5 border border-border">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <div className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center border border-primary/20">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  </div>
                  <span>Consultando base do ERP e cruzando dados...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Prompt Suggestions */}
            <div className="p-3 border-t border-border bg-muted/20">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Sugestões rápidas
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PROMPT_SUGGESTIONS.map((sug, i) => (
                  <button
                    key={i}
                    onClick={() => sendMessage(sug)}
                    className="text-[11px] text-foreground bg-background hover:bg-muted border border-border px-2.5 py-1 rounded-md transition-colors text-left"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                sendMessage()
              }}
              className="p-3 border-t border-border bg-background flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Pergunte sobre finanças, compras, clientes..."
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-border bg-background focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary placeholder:text-muted-foreground/60"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="p-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-colors disabled:opacity-50 cursor-pointer shadow-subtle"
                title="Enviar pergunta"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.div>
        </div>
      </div>
    </AnimatePresence>
  )
}
