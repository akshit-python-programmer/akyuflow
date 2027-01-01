import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource/jersey-15/400.css'
import '../styles/base.css'
import { readCountSwitch } from '../lib/counting'
import { LaunchApp, type Page } from './LaunchApp'

readCountSwitch()

const root = document.getElementById('root')!
// Another site could put this page in an invisible frame and steer clicks onto "Manage billing".
// GitHub Pages cannot send the header that forbids it, so inside a frame the page is only a link.
createRoot(root).render(window.top === window.self
  ? <StrictMode><LaunchApp page={root.dataset.page as Page} /></StrictMode>
  : <p><a href={window.location.href} target="_blank" rel="noopener">Open Akyu in its own tab</a></p>)
