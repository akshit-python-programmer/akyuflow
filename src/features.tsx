import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource/jersey-15/400.css'
import './styles/base.css'
import { FeaturesPage } from './FeaturesPage'
import { readCountSwitch } from './lib/counting'
import { initAnalytics } from './lib/track'
import { visitorSource } from './lib/utm'

readCountSwitch()
visitorSource()
initAnalytics()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FeaturesPage />
  </StrictMode>,
)
