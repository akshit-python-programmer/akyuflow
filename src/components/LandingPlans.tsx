import { useState } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import { siteHref } from '../lib/audience'
import { track } from '../lib/track'
import { price, useCurrency } from '../lib/currency'
import type { PlanKey } from '../launch/config'
import { PlanChooser } from '../launch/PlanChooser'
import { site } from '../site.config'
import { CurrencySwitch } from './CurrencySwitch'
import { RefundPromise } from './RefundPromise'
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
  'Sync across your computers',
]

export function LandingPlans() {
  const [plan, setPlan] = useState<PlanKey>('pro_monthly')
  const currency = useCurrency()
  return (
    <section id="plans" className="section pricing" data-recap="Plans">
      <div className="wrap">
        <header className="sechead sechead--center" data-reveal>
          <h2>One plan. Everything in it.</h2>
          <p className="lede">
            Pick a plan, sign in with Google, install Akyu on your computer. That’s the whole setup.
          </p>
        </header>

        <div className="pricing__layout">
          <div className="pricing__plans" data-reveal>
            {/* Signed in already, the pricing page goes straight on to Dodo's checkout. */}
            <PlanChooser
              viewer="signed_out"
              selected={plan}
              select={setPlan}
              label="Start free trial"
              next={`Next: sign in with Google, then add a card. ${price(0, currency)} today.`}
              go={() => {
                track('cta_click', { cta: 'plan', placement: 'pricing', plan })
                window.location.assign(siteHref('pricing/?plan=' + plan))
              }}
            />
            <RefundPromise />
            <CurrencySwitch />
            <p className="pricing__assure small">
              One free trial per person. Any tax is added at checkout by {site.legal.paymentProvider}.
            </p>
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
          </div>
        </div>

      </div>
    </section>
  )
}
