import type { ReactNode } from 'react'
import { copy } from '../lib/copy'
import { siteHref } from '../lib/audience'
import { YEARLY_PER_MONTH } from '../launch/Plans'
import { plans, storeUrl, TRIAL_DAYS } from '../launch/config'
import { onPhone } from '../lib/device'
import { site } from '../site.config'
import './Faq.css'

/**
 * The questions people ask before they pay. Every answer must stay true to the
 * app: keep the privacy ones in step with the Privacy section and page.
 */
export function Faq() {
  const c = copy()
  const monthly = plans.find((p) => p.period === 'month')
  const yearly = plans.find((p) => p.period === 'year')

  const items: ReadonlyArray<{ q: string; a: ReactNode }> = [
    {
      q: 'How much is Akyu?',
      a: (
        <p>
          Akyu Pro is ${monthly?.amount} a month, or ${yearly?.amount} a year (that’s ${YEARLY_PER_MONTH} a month).
          Both plans are the same app with everything in it. <a href="#plans">See plans</a>.
        </p>
      ),
    },
    {
      q: 'Is there a free trial?',
      a: (
        <p>
          Yes: {TRIAL_DAYS} days of Akyu Pro, free. You add a card at checkout and nothing is charged until the trial
          ends. Cancel from your account before then and you pay nothing. There is one free trial per person, so an
          account that has had a trial or a plan before starts paying straight away.
        </p>
      ),
    },
    {
      q: 'Does Akyu read my screen?',
      a: (
        <p>
          No. It takes no screenshots. It reads text only when you select it and press Fix my message or Ask about
          this. If you turn on the activity log (it’s off until you do), Akyu notes which app and window title are in
          front, and keeps that on your PC.
        </p>
      ),
    },
    {
      q: 'Will Akyu send emails or messages for me?',
      a: (
        <p>
          Never. Fix my message pastes the new words back into the box you were typing in, and pressing Send is always
          your click. Changes to your plan wait for you to press Apply.
        </p>
      ),
    },
    {
      q: 'Does it work offline?',
      a: (
        <p>
          Your tasks, calendar, timer, reminders and nudges all work offline, and changes sync when you’re back. Talking
          to Akyu’s AI needs the internet; while you’re offline, Plan my day uses the planner on your PC instead.
        </p>
      ),
    },
    {
      q: 'Can I use it on more than one PC?',
      a: <p>Yes. Sign in with the same Google account on each Windows PC, and your tasks and calendar stay in step.</p>,
    },
    {
      q: 'Is there a Mac version?',
      a: (
        <p>
          It’s planned for {site.macShipDate}. See <a href={siteHref('future/')}>what’s next</a> for what else
          is on the way.
        </p>
      ),
    },
    {
      q: 'How do I get Akyu on my PC?',
      a: onPhone ? (
        <p>
          <a href="#pc-link">Email yourself the link</a> and open it on your PC. It takes you to the app and the
          free trial. Sign in there with Google.
        </p>
      ) : (
        <p>
          Get it from the{' '}
          <a href={storeUrl} target="_blank" rel="noopener">
            Microsoft Store
          </a>{' '}
          and sign in with Google. Start your free trial here or from the app, with the same Google account.
        </p>
      ),
    },
    {
      q: 'How do I cancel?',
      a: (
        <p>
          Open your account and choose Manage billing. Your access carries on until the end of the period you paid for.
        </p>
      ),
    },
    {
      q: c.faq.otherQuestion,
      a: <p>{c.faq.otherAnswer}</p>,
    },
  ]

  return (
    <section className="section faq" id="faq" data-recap="the questions">
      <div className="wrap">
        <header className="sechead" data-reveal>
          <h2>Fair questions</h2>
        </header>
        <div className="faq__list" data-reveal>
          {items.map((item) => (
            <details className="faq__item" key={item.q}>
              <summary>{item.q}</summary>
              <div className="faq__answer">{item.a}</div>
            </details>
          ))}
        </div>
        <p className="faq__more small soft">
          Something else? <a href={siteHref('contact/')}>Ask {site.founder.name.split(' ')[0]} directly</a>.
        </p>
      </div>
    </section>
  )
}
