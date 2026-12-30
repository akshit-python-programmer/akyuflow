import { useEffect, type ReactNode } from 'react'
import { preparePageNavigation, useHashJump } from '../lib/hold'
import { useReveal } from '../lib/inview'
import { startVisit } from '../lib/visit'
import { Companion } from './Companion'
import { Footer } from './Footer'
import { Header } from './Header'

/** What the home page and the Features page share: header, footer, the corner ghost and the page's timer. */
export function SiteFrame({ children }: { children: ReactNode }) {
  useReveal()
  useHashJump()

  useEffect(() => {
    startVisit()
    const onPageLinkClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      const link = target.closest<HTMLAnchorElement>('a[href^="#"]')
      if (!link) return
      const id = link.getAttribute('href')?.slice(1)
      const destination = id ? document.getElementById(id) : null
      if (destination) preparePageNavigation(destination)
    }
    document.addEventListener('click', onPageLinkClick, true)
    return () => document.removeEventListener('click', onPageLinkClick, true)
  }, [])

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <Companion />
    </>
  )
}
