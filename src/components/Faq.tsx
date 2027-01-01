import type { ReactNode } from 'react'
import { copy } from '../lib/copy'
import { siteHref } from '../lib/audience'
import { REFUND_DAYS, storeUrl, TRIAL_DAYS } from '../launch/config'
import { onPhone } from '../lib/device'
import { site } from '../site.config'
import './Faq.css'

/**
 * The six questions people ask before they pay. Every answer must stay true to the
 * app: keep the privacy one in step with the Privacy sections and page, and all six in
 * step with the structured data and the plain copy in index.html.
 */
export function Faq() {
  const c = copy()

  const items: ReadonlyArray<{ q: string; a: ReactNode }> = [
    {
      q: 'How does the free trial work?',
      a: (
        <>
          <p>
            You get {TRIAL_DAYS} days of Akyu Pro, free. You add a card at checkout and nothing is charged until the
            trial ends. Cancel from your account before then and you pay nothing. If you are charged and didn’t want it,
            email within {REFUND_DAYS} days of your first payment for a full refund.
          </p>
          <p>
            There is one free trial per person, so an account that has had a trial or a plan before starts paying
            straight away. Cancel a paid plan and it carries on until the end of the period you paid for.
          </p>
        </>
      ),
    },
    {
      q: 'Does Akyu read my screen?',
      a: (
        <p>
          No. It takes no screenshots. It reads text only when you select it and press Fix my message or Ask about
          this. During a focus session it checks the title of the window in front. If you turn on the activity log
          (it’s off until you do), Akyu notes which app and window title are in front, and keeps that on your computer.
        </p>
      ),
    },
    {
      q: 'Does it work offline?',
      a: (
        <p>
          Your tasks, calendar, timer, reminders and nudges all work offline, and changes sync when you’re back. Talking
          to Akyu’s AI needs the internet; while you’re offline, Plan my day uses the planner on your computer instead.
        </p>
      ),
    },
    {
      q: 'Does it run on a Mac, or on more than one computer?',
      a: (
        <p>
          Akyu runs on Windows 10 and 11. There is a <a href={siteHref('download/')}>beta for Macs</a> with an Apple
          chip (M1 or newer) and macOS 15 or newer; Apple hasn’t checked it yet, so macOS asks you to allow it the
          first time. Sign in with the same Google account on each computer, and your tasks and calendar stay in step.
        </p>
      ),
    },
    {
      q: 'How do I get Akyu on my computer?',
      a: onPhone ? (
        <p>
          <a href="#pc-link">Email yourself the link</a> and open it on your computer. It takes you to the app and the
          free trial. Sign in there with Google.
        </p>
      ) : (
        <p>
          On Windows, get it from the{' '}
          <a href={storeUrl} target="_blank" rel="noopener">
            Microsoft Store
          </a>
          . On a Mac, <a href={siteHref('download/')}>download the beta</a>. Sign in with Google, and start your free
          trial here or from the app, with the same Google account.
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
