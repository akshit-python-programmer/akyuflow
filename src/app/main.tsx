import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource/jersey-15/400.css'
import '../styles/base.css'
import './app.css'
import { AkyuApp } from './ui/AkyuApp'

const root = document.getElementById('root')!
// Inside another site's frame the page could be steered by clicks it cannot see, so there it is only a link.
createRoot(root).render(window.top === window.self
  ? <StrictMode><AkyuApp /></StrictMode>
  : <p><a href={window.location.href} target="_blank" rel="noopener">Open Akyu in its own tab</a></p>)
