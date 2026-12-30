import '@fontsource-variable/caveat/wght.css'
import { GhostSprite } from '../ghost/GhostSprite'
import { siteHref } from '../lib/audience'
import { site } from '../site.config'
import portrait from '../../potrait.webp'
import './FounderNote.css'

/**
 * A handwritten letter from the founder. The whole letter is on the About page; `short` is the
 * home page's cut of it, above the pricing, using only sentences from the letter.
 * Written in Akshit's own voice: edit the words freely, they are the founder's,
 * not the product's. Keep anything about refunds in step with the Preorder box.
 */
export function FounderNote({ short = false }: { short?: boolean }) {
  if (!site.founder.show) return null

  return (
    <section className="section founder" id="founder" data-recap="A note from the founder">
      <div className="wrap founder__wrap">
        <h2 className="sr-only">A note from the founder</h2>
        <figure className="founder__paper">
          <span className="founder__tape" aria-hidden="true" />
          <blockquote className="hand founder__note">
            <div className="founder__intro">
              <div className="founder__intro-copy">
                <p className="founder__hi">Hey, I'm Akshit Kumar Lall.</p>
                {short ? (
                  <p>
                    I'm a college student, and I'm building Akyu <mark>by hand</mark>, between classes and
                    assignments. I know the feeling. You look up and the afternoon is gone. I wanted something that
                    sits next to you and <u>gently</u> brings you back, <mark>without the guilt</mark>.
                  </p>
                ) : (
                  <p>
                    I'm a college student, and I'm building Akyu <mark>by hand</mark>. Line by line, late at night,
                    between classes and assignments. Every pixel of that little ghost, every nudge, every word on
                    this page is something I sat with until it felt right.
                  </p>
                )}
              </div>
              <figure className="founder__portrait">
                <span className="founder__photo-tape" aria-hidden="true" />
                <img src={portrait} alt="Portrait of Akshit Kumar Lall, founder of Akyu" />
                <figcaption className="hand">A little hello from Akshit</figcaption>
              </figure>
            </div>
            {!short && (
              <>
                <p>
                  I'm building it because I know the feeling. You look up and the afternoon is gone. You meant to
                  start, and you didn't, and then you feel bad about it. Again. I wanted something that sits next to
                  you and <u>gently</u> brings you back, <mark>without the guilt</mark>.
                </p>
                <p>Thank you for reading this far. It means more than you know.</p>
              </>
            )}
          </blockquote>
          <figcaption className="founder__sign">
            <span className="hand founder__sig">{site.founder.signature}</span>
            <span className="small soft">
              {site.founder.name}, founder of Akyu
              {short && (
                <>
                  {' · '}
                  <a className="link" href={siteHref('about/#founder')}>
                    Read the whole letter
                  </a>
                </>
              )}
              {!short && site.founder.website && (
                <>
                  {' · '}
                  <a className="link" href={site.founder.website} rel="noopener">
                    {site.founder.website.replace(/^https?:\/\//, '')}
                  </a>
                </>
              )}
            </span>
            <span className="founder__ghost" aria-hidden="true">
              <GhostSprite unit={3} mood="happy" />
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
