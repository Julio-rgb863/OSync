'use client'

import { useTheme } from '@/components/providers/theme-provider'
import { Sun, Moon, Bell, Search, Sparkles } from 'lucide-react'
import { useCommandCenter } from '@/components/providers/command-center-provider'

export function Header() {
  const { theme, setTheme } = useTheme()
  const { openCommandCenter, toggleAiDrawer } = useCommandCenter()

  return (
    <header className="h-12 border-b border-border bg-background flex items-center justify-between px-4 flex-shrink-0 select-none">
      {/* Left: Organization / Branch & Global Quick Search */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">OSync Enterprise</span>
          <span className="text-border">/</span>
          <span className="hover:text-foreground cursor-pointer transition-colors">Matriz Principal</span>
        </div>

        {/* Command Center Palette Trigger */}
        <div
          onClick={openCommandCenter}
          className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-md bg-muted/60 border border-border text-xs text-muted-foreground w-72 cursor-pointer hover:border-primary/50 hover:bg-muted/80 transition-all shadow-subtle group"
        >
          <Search className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
          <span className="flex-1 text-[11px] truncate group-hover:text-foreground transition-colors">
            Comandos, telas ou pergunte à IA...
          </span>
          <kbd className="text-[10px] font-mono border border-border rounded px-1 bg-background text-muted-foreground group-hover:border-primary/40">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right: AI Copilot, Operational Status, Notifications & Theme Toggle */}
      <div className="flex items-center gap-2.5">
        {/* AI Copilot Trigger Button */}
        <button
          onClick={toggleAiDrawer}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-primary bg-primary/10 hover:bg-primary/15 border border-primary/25 transition-all cursor-pointer shadow-subtle"
          title="Abrir Assistente Empresarial com IA (⌘J)"
        >
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span className="hidden sm:inline text-[11px]">AI Copilot</span>
          <kbd className="hidden lg:inline text-[9px] font-mono border border-primary/30 rounded px-1 text-primary">
            ⌘J
          </kbd>
        </button>

        {/* Sync Status Badge */}
        <div className="hidden lg:flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/60">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Sincronizado
        </div>

        {/* Notifications */}
        <button
          className="relative p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title="Notificações"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-primary rounded-full" />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
          title="Alternar tema"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  )
}
