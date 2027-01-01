import { Faq } from './components/Faq'
import { FinalCta } from './components/FinalCta'
import { FounderNote } from './components/FounderNote'
import { FromApp } from './components/FromApp'
import { Hero } from './components/Hero'
import { LandingPlans } from './components/LandingPlans'
import { PrivacyBrief } from './components/PrivacyBrief'
import { Quotes } from './components/Quotes'
import { SiteFrame } from './components/SiteFrame'
import { ThreeThings } from './components/ThreeThings'

/**
 * The home page, kept to seven short parts so the plans are never far away. Everything
 * else Akyu does today is on the Features page (FeaturesPage.tsx). What is not in the
 * app yet lives on the What's next page (future/), never here.
 */
export function App() {
  return (
    <SiteFrame>
      <FromApp />
      <Hero />
      <ThreeThings />
      <PrivacyBrief />
      <FounderNote short />
      <Quotes className="wrap quotes--home" />
      <LandingPlans />
      <Faq />
      <FinalCta />
    </SiteFrame>
  )
}
