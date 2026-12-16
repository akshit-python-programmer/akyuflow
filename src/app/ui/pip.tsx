/**
 * The ghost in its own little always-on-top window, so it floats over your
 * other windows the way it does on the Windows desktop. Uses the Document
 * Picture-in-Picture API (Chrome and Edge 116 and later).
 */

import { StrictMode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { setUi } from '../model/ui'
import { FloatingGhost } from './FloatingGhost'

interface PipApi {
  requestWindow(options: { width: number; height: number; disallowReturnToOpener?: boolean }): Promise<Window>
  window: Window | null
}

function api(): PipApi | undefined {
  return (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture
}

export function canFloat(): boolean {
  return typeof window !== 'undefined' && !!api() && window.top === window.self
}

let root: Root | null = null
let pipWindow: Window | null = null

function copyStyles(target: Document) {
  const base = target.createElement('base')
  base.href = location.href
  target.head.append(base)
  for (const node of document.querySelectorAll('link[rel="stylesheet"], style')) {
    const copy = node.cloneNode(true) as HTMLElement
    if (copy instanceof HTMLLinkElement) copy.href = (node as HTMLLinkElement).href
    target.head.append(copy)
  }
  // Theme and accent live on <html>.
  const html = document.documentElement
  target.documentElement.className = html.className
  target.documentElement.setAttribute('style', html.getAttribute('style') ?? '')
  target.documentElement.dataset.theme = html.dataset.theme ?? 'light'
}

/** Keeps the floating window's theme in step with the main one. */
export function syncFloatingTheme() {
  if (!pipWindow) return
  const html = document.documentElement
  const target = pipWindow.document.documentElement
  target.setAttribute('style', html.getAttribute('style') ?? '')
  target.dataset.theme = html.dataset.theme ?? 'light'
}

export async function openFloating(): Promise<boolean> {
  const pip = api()
  if (!pip) return false
  if (pipWindow) {
    pipWindow.focus()
    return true
  }
  try {
    const win = await pip.requestWindow({ width: 280, height: 340 })
    pipWindow = win
    copyStyles(win.document)
    win.document.title = 'Akyu'
    win.document.body.className = 'a-pipbody'
    const host = win.document.createElement('div')
    win.document.body.append(host)
    root = createRoot(host)
    root.render(
      <StrictMode>
        <FloatingGhost />
      </StrictMode>,
    )
    setUi({ pipOpen: true })
    win.addEventListener('pagehide', () => {
      root?.unmount()
      root = null
      pipWindow = null
      setUi({ pipOpen: false })
    })
    return true
  } catch {
    return false
  }
}

export function closeFloating() {
  pipWindow?.close()
}
