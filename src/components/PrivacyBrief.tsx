import { siteHref } from '../lib/audience'
import './PrivacyBrief.css'

/**
 * What Akyu sees and what it doesn't, short enough to read before paying. The full detail is
 * in Privacy.tsx on the Features page: keep the two, the FAQ and the Privacy page in step.
 */
export function PrivacyBrief() {
  return (
    <section className="section brief" id="privacy" data-recap="Privacy">
      <div className="wrap">
        <h2 data-reveal>What it sees, and what it doesn’t.</h2>
        <div className="brief__grid" data-reveal>
          <div className="card">
            <h3>It sees</h3>
            <ul className="ticks">
              <li>What you tell it. That goes to a cloud AI with a short picture of your day.</li>
              <li>Text you select, only when you press a writing shortcut.</li>
              <li>The title of the window in front, only during a focus session.</li>
            </ul>
          </div>
          <div className="card card--lilac">
            <h3>It doesn’t</h3>
            <ul className="ticks brief__no">
              <li>Take screenshots.</li>
              <li>Send a message or change your plan without your OK.</li>
              <li>Log your apps, unless you turn that on. The log never leaves your computer.</li>
            </ul>
          </div>
        </div>
        <p className="brief__more">
          <a className="link" href={siteHref('features/#privacy')}>
            See exactly what leaves your computer
          </a>
        </p>
      </div>
    </section>
  )
}
