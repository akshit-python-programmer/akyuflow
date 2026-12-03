import { useEffect } from 'react'
import { Companion } from './components/Companion'
import { DaySlips } from './components/DaySlips'
import { Faq } from './components/Faq'
// import { Familiar } from './components/Familiar'
import { FinalCta } from './components/FinalCta'
import { Footer } from './components/Footer'
import { FounderNote } from './components/FounderNote'
import { FromApp } from './components/FromApp'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { HowItWorks } from './components/HowItWorks'
import { LandingPlans } from './components/LandingPlans'
import { MeetAkyu } from './components/MeetAkyu'
import { NudgeSection } from './components/NudgeSection'
import { Privacy } from './components/Privacy'
import { RecapSection } from './components/RecapSection'
import { TalkSection } from './components/TalkSection'
import { TimeSection } from './components/TimeSection'
import { Toolkit } from './components/Toolkit'
import { WritingSection } from './components/WritingSection'
import { preparePageNavigation } from './lib/hold'
import { useReveal } from './lib/inview'
import { startVisit } from './lib/visit'

/**
 * The landing page, as a story: the problem, the ghost, then one chapter per
 * thing Akyu does today, how to start, why it is safe, the founder, the price,
 * the questions, and one last button. Features that are not in the app yet live
 * on the What's next page (future/), never here.
 */
export function App() {
  useReveal()

  // A link like /#plans arrives before the page is drawn, so the browser cannot find
  // the section itself. Go there once React has drawn it.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    const destination = id ? document.getElementById(id) : null
    if (!destination) return
    preparePageNavigation(destination)
    const jump = () => destination.scrollIntoView({ block: 'start', behavior: 'instant' })
    jump()
    // Fonts and pictures arriving can push the section down a little: settle once more.
    const timer = window.setTimeout(jump, 400)
    return () => window.clearTimeout(timer)
  }, [])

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
      <main id="main">
        <FromApp />
        <Hero />
        {/* <Familiar /> */}
        <MeetAkyu />
        <TalkSection />
        <DaySlips />
        <TimeSection />
        <NudgeSection />
        <WritingSection />
        <RecapSection />
        <Toolkit />
        <HowItWorks />
        <Privacy />
        <FounderNote />
        <LandingPlans />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <Companion />
    </>
  )
}
