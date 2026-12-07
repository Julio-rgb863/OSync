'use client'

import * as React from 'react'

type Theme = 'light' | 'dark' | 'system'

interface ThemeContextValue {
  theme: string
  setTheme: (theme: string) => void
  resolvedTheme: 'light' | 'dark'
}

const ThemeContext = React.createContext<ThemeContextValue>({
  theme: 'dark',
  setTheme: () => {},
  resolvedTheme: 'dark',
})

interface ThemeProviderProps {
  children: React.ReactNode
  attribute?: string
  defaultTheme?: Theme
  enableSystem?: boolean
  disableTransitionOnChange?: boolean
}

export function ThemeProvider({
  children,
  defaultTheme = 'dark',
  enableSystem = true,
}: ThemeProviderProps) {
  const [theme, setThemeState] = React.useState<string>(defaultTheme)
  const [resolvedTheme, setResolvedTheme] = React.useState<'light' | 'dark'>(
    defaultTheme === 'light' ? 'light' : 'dark'
  )

  const applyTheme = React.useCallback(
    (nextTheme: string) => {
      const root = document.documentElement
      let resolved: 'light' | 'dark' = 'dark'

      if (nextTheme === 'system' && enableSystem) {
        resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      } else {
        resolved = nextTheme === 'light' ? 'light' : 'dark'
      }

      root.classList.remove('light', 'dark')
      root.classList.add(resolved)
      setResolvedTheme(resolved)
    },
    [enableSystem]
  )

  React.useEffect(() => {
    const saved = localStorage.getItem('theme') || defaultTheme
    setThemeState(saved)
    applyTheme(saved)
  }, [defaultTheme, applyTheme])

  const setTheme = React.useCallback(
    (nextTheme: string) => {
      setThemeState(nextTheme)
      localStorage.setItem('theme', nextTheme)
      applyTheme(nextTheme)
    },
    [applyTheme]
  )

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  return React.useContext(ThemeContext)
}
