import { GhostSprite } from '../ghost/GhostSprite'
import { SITE_ROOT } from '../lib/audience'
import { short } from '../lib/format'
import { ghostLook, recap, setGhostHidden, useVisit } from '../lib/visit'
import { site } from '../site.config'
import { SiteLinks } from './SiteLinks'
import './Footer.css'

export function Footer() {
  // Subscribing re-renders this once a second, which is what keeps the recap current.
  const visit = useVisit()
  const { level, tone } = ghostLook(visit)
  const visitRecap = recap()
  const email = site.supportEmail.trim()
  const counted = site.analytics.provider !== 'none'

  return (
    <footer className="footer">
      <div className="wrap footer__in">
        <div className="footer__recap">
          <GhostSprite unit={3} level={level} tone={tone} />
          <div>
            <p className="footer__line pixel">
              You've been here {short(visitRecap.totalSec)}.
              {visitRecap.longest && (
                <>
                  {' '}
                  Longest stop: {visitRecap.longest.name} ({short(visitRecap.longest.sec)}).
                </>
              )}
              {visitRecap.drifts > 0 && (
                <>
                  {' '}
                  Away {visitRecap.drifts === 1 ? 'once' : `${visitRecap.drifts} times`} ({short(visitRecap.driftSec)}).
                </>
              )}
            </p>
            <p className="small soft">
              That is a recap of this visit, the way Akyu recaps a day. It was counted in this tab and is not stored or
              sent anywhere.
            </p>
          </div>
        </div>

        <div className="footer__meta small soft">
          <SiteLinks root={SITE_ROOT} />
          <p>Akyu for Windows and Mac. Built by {site.founder.name}.</p>
          {email && (
            <p>
              <a href={`mailto:${email}`}>{email}</a>
            </p>
          )}
          {counted && <p>This site counts visits and button clicks. It does not use cookies.</p>}
          {visit.ghostHidden && (
            <p>
              <button type="button" className="footer__back link" onClick={() => setGhostHidden(false)}>
                Bring the ghost back
              </button>
            </p>
          )}
          <p>
            © {new Date().getFullYear()} Akyu, by {site.founder.name}
            {site.founder.website && (
              <>
                {' · '}
                <a href={site.founder.website} rel="noopener">
                  {site.founder.website.replace(/^https?:\/\//, '')}
                </a>
              </>
            )}
          </p>
          <div className="footer__featured">
            <p>Featured on</p>
            <p className="footer__badges">
              <a href="https://twelve.tools" target="_blank" rel="noopener">
                <img
                  src="https://twelve.tools/badge1-light.svg"
                  alt="Featured on Twelve Tools"
                  width="148"
                  height="40"
                  loading="lazy"
                />
              </a>
              <a href="https://startupfa.me/s/akyu?utm_source=akyu.life" target="_blank" rel="noopener">
                <img
                  src="https://startupfa.me/badges/featured-badge.webp"
                  alt="Akyu - Featured on Startup Fame"
                  width="171"
                  height="54"
                  loading="lazy"
                />
              </a>
              <a href="https://fazier.com" target="_blank" rel="noopener">
                <img
                  src="https://fazier.com/api/v1//public/badges/launch_badges.svg"
                  alt="Launched on Fazier"
                  width="148"
                  height="40"
                  loading="lazy"
                />
              </a>
            </p>
            <p>
              <a href="https://www.toolpilot.ai" target="_blank" rel="noopener">
                Toolpilot
              </a>
              {' · '}
              <a href="https://dang.ai" target="_blank" rel="noopener">
                Dang.ai
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
