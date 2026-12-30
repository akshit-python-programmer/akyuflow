import { useEffect } from 'react'
import { PcLinkJump, TrialLink } from './components/Cta'
import { DaySlips } from './components/DaySlips'
import { Demo } from './components/Demo'
import { FinalCta } from './components/FinalCta'
import { HowItWorks } from './components/HowItWorks'
import { MeetAkyu } from './components/MeetAkyu'
import { NudgeSection } from './components/NudgeSection'
import { Privacy } from './components/Privacy'
import { Pronounce } from './components/Pronounce'
import { RecapSection } from './components/RecapSection'
import { SiteFrame } from './components/SiteFrame'
import { TalkSection } from './components/TalkSection'
import { TimeSection } from './components/TimeSection'
import { Toolkit } from './components/Toolkit'
import { WritingSection } from './components/WritingSection'
import { isTarget, requestDemo } from './lib/akyu'
import { copy } from './lib/copy'
import { onPhone } from './lib/device'
import { setOnStage } from './lib/visit'
import './FeaturesPage.css'

/** The demo someone asked the home page's corner ghost for (features/?ask=plan). */
const ASKED = new URLSearchParams(window.location.search).get('ask')

function FeaturesHead() {
  const c = copy()
  return (
    <section className="section fhead" id="features" data-recap="the top of the page">
      <div className="wrap fhead__in">
        <div className="fhead__copy">
          <Pronounce />
          <p className="fhead__kicker pixel">{c.hero.kicker}</p>
          <h1>Everything Akyu does.</h1>
          <p className="lede">{c.hero.sub}</p>
          {onPhone ? <PcLinkJump placement="features" className="btn" /> : <TrialLink placement="features" />}
        </div>
        <Demo />
      </div>
    </section>
  )
}

/**
 * Everything in the app today, one chapter each, with the drawings and demos that were on
 * the home page. Anything not in the app yet belongs on the What's next page (future/).
 */
export function FeaturesPage() {
  useEffect(() => {
    // No big ghost on this page, so the corner one is needed from the start.
    setOnStage('hero', false)
    if (!isTarget(ASKED)) return
    const address = new URL(window.location.href)
    address.searchParams.delete('ask') // so a reload does not run it again
    window.history.replaceState(null, '', address)
    const timer = window.setTimeout(() => requestDemo(ASKED, true), 400)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <SiteFrame>
      <FeaturesHead />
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
      <FinalCta />
    </SiteFrame>
  )
}
