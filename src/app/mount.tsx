import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/tokens.css'
import '../styles/base.css'
import { registerOffline } from './offline.ts'

export function mount(node: ReactNode, containerId = 'root'): void {
  const container = document.getElementById(containerId)
  if (!container) throw new Error(`Missing #${containerId} in the page shell`)
  createRoot(container).render(<StrictMode>{node}</StrictMode>)
  registerOffline()
}
