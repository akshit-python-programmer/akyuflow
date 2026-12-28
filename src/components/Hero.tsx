import { HeroGhost } from '../ghost/HeroGhost'
import { siteHref } from '../lib/audience'
import { copy } from '../lib/copy'
import { onPhone } from '../lib/device'
import { track } from '../lib/track'
import { YEARLY_PER_MONTH } from '../launch/Plans'
import { storeUrl, TRIAL_DAYS } from '../launch/config'
import { PlanLink } from './Cta'
import { Demo } from './Demo'
import { PcLinkForm } from './PcLinkForm'
import { Pronounce } from './Pronounce'
import windowsLogo from '../../windows.png'
import macOSLogo from '../../mac-os-logo.png'
import './Hero.css'

/** Short promises under the buttons. Each one is true of the app today. */
const TRUST = ['Works offline', 'Nothing changes without your OK', 'No streaks, no guilt']

/** On a phone: what Akyu is, the ghost, and the link to open on a PC. No Store buttons, since
 * nothing can be installed from here. */
function PhoneHero() {
  const c = copy()

  return (
    <div className="wrap hero__phone">
      <h1>
        {c.hero.headline.lead}
        <span className="hero__mark">{c.hero.headline.mark}</span>
        {c.hero.headline.tail}
      </h1>
      <div className="hero__ghost">
        <HeroGhost />
        <p className="hero__timing">
          <span className="small soft pixel">“What's on your plate today?”</span>
        </p>
      </div>
      <PcLinkForm placement="hero" id="pc-link" />
      <a
        className="link hero__trial"
        href="#plans"
        onClick={() => track('cta_click', { cta: 'plans', placement: 'hero' })}
      >
        Start your free trial
      </a>
      <p className="hero__sub">{c.hero.sub}</p>
      <p className="hero__price small soft">
        Out now on Windows. {TRIAL_DAYS} days free, then from ${YEARLY_PER_MONTH} a month, billed yearly. Cancel anytime.
      </p>
      <ul className="hero__trust" aria-label="Promises">
        {TRUST.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  )
}

export function Hero() {
  const c = copy()

  return (
    <section className="hero" id="top" data-recap="the top of the page">
      {onPhone ? <PhoneHero /> : <div className="wrap hero__grid">
        <div className="hero__copy">
          <Pronounce />
          <p className="hero__kicker pixel">{c.hero.kicker}</p>
          <h1>
            {c.hero.headline.lead}
            <span className="hero__mark">{c.hero.headline.mark}</span>
            {c.hero.headline.tail}
          </h1>
          <p className="hero__sub">{c.hero.sub}</p>
          <div className="hero__actions">
            <PlanLink placement="hero" label="Start your free trial" />
            <a className="link" href="#meet">
              See what it does
            </a>
          </div>
          <p className="hero__price small soft">
            Out now on Windows. {TRIAL_DAYS} days free, then from ${YEARLY_PER_MONTH} a month, billed yearly. Cancel anytime.
          </p>
          <ul className="hero__trust" aria-label="Promises">
            {TRUST.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <ul className="hero__platforms" aria-label="Platform availability">
            <li>
              <a
                className="hero__platform hero__platform--buy"
                href={storeUrl}
                target="_blank"
                rel="noopener"
                onClick={() => track('cta_click', { cta: 'store', placement: 'hero_windows' })}
              >
                <img src={windowsLogo} alt="" />
                <span>
                  <strong>Windows</strong>
                  <small>Get it from Microsoft Store<span className="sr-only"> (opens in a new tab)</span></small>
                </span>
              </a>
            </li>
            <li className="hero__platform hero__platform--later">
              <img src={macOSLogo} alt="" />
              <span>
                <strong>macOS</strong>
                <small>
                  Planned · <a href={siteHref('future/')}>what’s next</a>
                </small>
              </span>
            </li>
          </ul>
        </div>

        <div className="hero__ghost">
          <HeroGhost />
          <p className="hero__timing">
            <span className="small soft pixel">“What's on your plate today?”</span>
          </p>
        </div>
      </div>}

      <div className="wrap hero__demo" id="demo">
        <Demo />
      </div>
    </section>
  )
}
