import { GhostSprite } from '../ghost/GhostSprite'
import { homeHref, siteHref } from '../lib/audience'
import { onPhone } from '../lib/device'
import { LoginLink, PcLinkJump, TrialLink } from './Cta'
import './Header.css'

export function Header() {
  return (
    <header className="header">
      <div className="wrap header__in">
        <a className="header__brand" href={homeHref('#top')} aria-label="Akyu, home">
          <GhostSprite unit={2} level={0.6} />
          <span className="pixel">akyu</span>
          <span className="header__say" aria-hidden="true">
            ack-u
          </span>
        </a>
        <nav className="header__links" aria-label="Site">
          <a href={siteHref('features/')}>Features</a>
          <a href={homeHref('#plans')}>Pricing</a>
          <a href={homeHref('#faq')}>Questions</a>
          <a href={siteHref('future/')}>What’s next</a>
        </nav>
        <nav className="header__nav" aria-label="Get Akyu">
          <LoginLink />
          {onPhone ? <PcLinkJump placement="header" /> : <TrialLink placement="header" className="btn btn--small" label="Start free trial" />}
        </nav>
      </div>
    </header>
  )
}
