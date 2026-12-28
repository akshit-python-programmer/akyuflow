import { GhostSprite } from '../ghost/GhostSprite'
import { siteHref } from '../lib/audience'
import { onPhone } from '../lib/device'
import { LoginLink, PcLinkJump, PlanLink } from './Cta'
import './Header.css'

export function Header() {
  return (
    <header className="header">
      <div className="wrap header__in">
        <a className="header__brand" href="#top" aria-label="Akyu, back to the top">
          <GhostSprite unit={2} level={0.6} />
          <span className="pixel">akyu</span>
          <span className="header__say" aria-hidden="true">
            ack-u
          </span>
        </a>
        <nav className="header__links" aria-label="On this page">
          <a href="#meet">Features</a>
          <a href="#plans">Pricing</a>
          <a href="#faq">Questions</a>
          <a href={siteHref('future/')}>What’s next</a>
        </nav>
        <nav className="header__nav" aria-label="Get Akyu">
          <LoginLink />
          {onPhone ? <PcLinkJump placement="header" /> : <PlanLink placement="header" small label="Get Akyu" />}
        </nav>
      </div>
    </header>
  )
}
