'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'

interface CommandCenterContextType {
  isOpen: boolean
  openCommandCenter: () => void
  closeCommandCenter: () => void
  toggleCommandCenter: () => void
  isAiDrawerOpen: boolean
  openAiDrawer: () => void
  closeAiDrawer: () => void
  toggleAiDrawer: () => void
}

const CommandCenterContext = createContext<CommandCenterContextType | undefined>(undefined)

export function CommandCenterProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false)

  const openCommandCenter = () => setIsOpen(true)
  const closeCommandCenter = () => setIsOpen(false)
  const toggleCommandCenter = () => setIsOpen((prev) => !prev)

  const openAiDrawer = () => setIsAiDrawerOpen(true)
  const closeAiDrawer = () => setIsAiDrawerOpen(false)
  const toggleAiDrawer = () => setIsAiDrawerOpen((prev) => !prev)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Toggle Command Palette: ⌘K or Ctrl+K
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsOpen((prev) => !prev)
      }

      // Toggle AI Assistant: ⌘J or Ctrl+J
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault()
        setIsAiDrawerOpen((prev) => !prev)
      }

      // Close on Escape if open
      if (e.key === 'Escape') {
        if (isOpen) setIsOpen(false)
        if (isAiDrawerOpen) setIsAiDrawerOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isAiDrawerOpen])

  return (
    <CommandCenterContext.Provider
      value={{
        isOpen,
        openCommandCenter,
        closeCommandCenter,
        toggleCommandCenter,
        isAiDrawerOpen,
        openAiDrawer,
        closeAiDrawer,
        toggleAiDrawer,
      }}
    >
      {children}
    </CommandCenterContext.Provider>
  )
}

export function useCommandCenter() {
  const context = useContext(CommandCenterContext)
  if (!context) {
    throw new Error('useCommandCenter deve ser usado dentro de um CommandCenterProvider')
  }
  return context
}
