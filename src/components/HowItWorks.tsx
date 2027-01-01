import type { ReactNode } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import { plans, TRIAL_DAYS } from '../launch/config'
import { price, useCurrency } from '../lib/currency'
import './HowItWorks.css'

/** Getting started, in three steps, each with a small drawing. */

function PlanArt() {
  const currency = useCurrency()
  return (
    <div className="startart startart--plan">
      <span className="startart__card">
        <b className="pixel">Yearly</b>
        <span>
          <strong>{price(plans[1].amount[currency], currency)}</strong> / year
        </span>
        <i className="startart__btn">Start free trial</i>
      </span>
      <span className="startart__google">
        <i>G</i> Continue with Google
      </span>
    </div>
  )
}

function InstallArt() {
  return (
    <div className="startart startart--install">
      <span className="startart__win">
        <span className="startart__bar pixel">Akyu setup</span>
        <span className="startart__progress">
          <i />
        </span>
        <span className="small">Installing…</span>
      </span>
    </div>
  )
}

function TimerArt() {
  return (
    <div className="timerart">
      <GhostSprite unit={4} level={0.62} anim="focused" />
      <p className="timerart__read">
        <span className="small soft">First task</span>
        <span className="timerart__time pixel">24:12</span>
      </p>
    </div>
  )
}

const STEPS: ReadonlyArray<{ title: string; body: string; art: ReactNode }> = [
  {
    title: 'Start your free trial',
    body: `Monthly or yearly. Sign in with Google and add a card: nothing is charged for ${TRIAL_DAYS} days.`,
    art: <PlanArt />,
  },
  {
    title: 'Install it',
    body: 'Get Akyu from the Microsoft Store, or download the Mac beta. Sign in with the same Google account.',
    art: <InstallArt />,
  },
  {
    title: 'Tell it your day',
    body: 'A few short screens, then your first focus timer is running. That’s the whole setup.',
    art: <TimerArt />,
  },
]

export function HowItWorks() {
  return (
    <section className="section how" id="how" data-recap="Getting started">
      <div className="wrap">
        <header className="sechead sechead--center" data-reveal>
          <p className="kicker pixel">
            <b>09</b>
            <span>Getting started</span>
          </p>
          <h2>Up and running in a couple of minutes.</h2>
        </header>
        <ol className="how__steps">
          {STEPS.map((step, i) => (
            <li className="how__step" key={step.title} data-reveal>
              <div className="how__art" aria-hidden="true">
                {step.art}
              </div>
              <span className="how__n pixel notch" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
