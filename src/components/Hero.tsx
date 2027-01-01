import { useState } from 'react'
import { HeroGhost } from '../ghost/HeroGhost'
import { siteHref } from '../lib/audience'
import { copy } from '../lib/copy'
import { useCurrency } from '../lib/currency'
import { onMac, onPhone } from '../lib/device'
import { track } from '../lib/track'
import { yearly } from '../launch/Plans'
import { storeUrl, TRIAL_DAYS } from '../launch/config'
import { site } from '../site.config'
import { TrialLink } from './Cta'
import { Demo } from './Demo'
import { DemoVideo, Spoken, type Line } from './DemoVideo'
import { PcLinkForm } from './PcLinkForm'
import './Hero.css'

function Headline() {
  const { headline } = copy().hero
  return (
    <h1>
      {headline.lead}
      <span className="hero__mark">{headline.mark}</span>
      {headline.tail}
    </h1>
  )
}

/** The big ghost and what it says: its own line, or the one being said in the recording. */
function Ghost({ line }: { line?: Line | null }) {
  return (
    <div className="hero__ghost">
      <HeroGhost />
      {line ? (
        <p className={`hero__says hero__says--${line.who}`}>
          <Spoken line={line} />
        </p>
      ) : (
        <p className="hero__says small soft pixel">“I'm right here while you work.”</p>
      )}
    </div>
  )
}

function Price() {
  const currency = useCurrency()
  return (
    <p className="hero__price small soft">
      Out now on Windows, and in beta on Mac. {TRIAL_DAYS} days free, then from {yearly(currency).perMonth} a month, billed yearly. Cancel anytime.
    </p>
  )
}

/** On a phone: what Akyu is, the ghost, and the link to open on a PC. No Store buttons, since
 * nothing can be installed from here. */
function PhoneHero() {
  return (
    <div className="wrap hero__phone">
      <Headline />
      <Ghost />
      <PcLinkForm placement="hero" id="pc-link" />
      <a
        className="link hero__trial"
        href="#plans"
        onClick={() => track('cta_click', { cta: 'plans', placement: 'hero' })}
      >
        Start your free trial
      </a>
      <p className="hero__sub">{copy().hero.short}</p>
      <Price />
      <div className="hero__demo" id="demo">
        {site.demoVideo.src ? <DemoVideo /> : <Demo />}
      </div>
    </div>
  )
}

/** On a computer: the headline and the one button beside the app itself, all on the first screen. */
export function Hero() {
  const [line, setLine] = useState<Line | null>(null)
  return (
    <section className="hero" id="top" data-recap="the top of the page">
      {onPhone ? <PhoneHero /> : <div className="wrap hero__grid">
        <div className="hero__copy">
          <Headline />
          <p className="hero__sub">{copy().hero.short}</p>
          <div className="hero__actions">
            <TrialLink placement="hero" />
          </div>
          <Price />
          <p className="hero__store small">
            {onMac ? (
              <a
                href={siteHref('download/')}
                onClick={() => track('cta_click', { cta: 'download_page', placement: 'hero_mac' })}
              >
                Or download the Mac beta
              </a>
            ) : (
              <a
                href={storeUrl}
                target="_blank"
                rel="noopener"
                onClick={() => track('cta_click', { cta: 'store', placement: 'hero_windows' })}
              >
                Or get the app from the Microsoft Store<span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </p>
        </div>

        <div className="hero__stage" id="demo">
          <Ghost line={line} />
          {site.demoVideo.src ? <DemoVideo onLine={setLine} /> : <Demo />}
        </div>
      </div>}
    </section>
  )
}
