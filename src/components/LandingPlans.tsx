import { GhostSprite } from '../ghost/GhostSprite'
import { siteHref } from '../lib/audience'
import { track } from '../lib/track'
import { Plans } from '../launch/Plans'
import { TRIAL_DAYS } from '../launch/config'
import { site } from '../site.config'
import './LandingPlans.css'

/** Everything Akyu Pro includes. Each line is in the app today. */
const INCLUDED = [
  'The desktop ghost and its focus timer',
  'Talk to Akyu, out loud or by typing',
  'Plan my day and Replan from now',
  'Today, Inbox, Week, calendar and tags',
  'Gentle drift nudges that learn from you',
  'Fix my message and Ask about this, in any app',
  'Daily recaps and the focus log',
  'Reminders, breaks, repeats and themes',
  'Sync across your Windows PCs',
]

export function LandingPlans() {
  return (
    <section id="plans" className="section pricing" data-recap="Plans">
      <div className="wrap">
        <header className="sechead sechead--center" data-reveal>
          <p className="kicker pixel">
            <b>11</b>
            <span>Pricing</span>
          </p>
          <h2>One plan. Everything in it.</h2>
          <p className="lede">
            Akyu Pro is the whole app: the ghost, the planner, voice, nudges, writing help and recaps. Try it free for{' '}
            {TRIAL_DAYS} days, then pay monthly, or save with a year.
          </p>
        </header>

        <div className="pricing__layout">
          <div className="pricing__plans" data-reveal>
            {/* Signed in already, the pricing page goes straight on to Dodo's checkout. */}
            <Plans
              trial
              choose={(plan) => {
                track('cta_click', { cta: 'plan', placement: 'pricing', plan })
                window.location.assign(siteHref('pricing/?plan=' + plan))
              }}
            />
            <ul className="pricing__assure small">
              <li>Card at checkout, nothing charged for {TRIAL_DAYS} days</li>
              <li>Cancel before the trial ends and pay nothing</li>
              <li>One free trial per person. Cancel anytime from your account</li>
              <li>Secure checkout by {site.legal.paymentProvider}</li>
              <li>Prices in USD, taxes shown at checkout</li>
            </ul>
          </div>

          <div className="pricing__included card card--lilac" data-reveal>
            <span className="pricing__ghost" aria-hidden="true">
              <GhostSprite unit={3} mood="happy" anim="idle" />
            </span>
            <h3>Everything included</h3>
            <ul className="ticks">
              {INCLUDED.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="small soft">
              Questions first? <a href={siteHref('contact/')}>Write to {site.founder.name.split(' ')[0]}</a>. A
              real person reads every message.
            </p>
          </div>
        </div>

      </div>
    </section>
  )
}
