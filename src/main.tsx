import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource/jersey-15/400.css'
import './styles/base.css'
import { App } from './App'
import { applyAudience } from './lib/audience'
import { readCountSwitch } from './lib/counting'
import { goToMovedSection } from './lib/moved'
import { initAnalytics } from './lib/track'
import { visitorSource } from './lib/utm'

readCountSwitch() // ?count=off keeps this browser out of the numbers
applyAudience() // ?for=productivity swaps the title and description too
visitorSource() // remember the UTM tags from the arrival link for the waitlist

if (!goToMovedSection()) {
  initAnalytics()
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
