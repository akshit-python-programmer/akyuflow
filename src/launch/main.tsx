import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource/jersey-15/400.css'
import '../styles/base.css'
import { LaunchApp, type Page } from './LaunchApp'

const root = document.getElementById('root')!
createRoot(root).render(<StrictMode><LaunchApp page={root.dataset.page as Page} /></StrictMode>)
