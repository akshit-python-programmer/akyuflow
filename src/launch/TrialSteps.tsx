import { plans, TRIAL_DAYS } from './config'

/**
 * What the free trial costs and when, as three dates, for anyone about to add a card. Promise only
 * what happens: Dodo's own email about the first charge goes out a week before it, which on a
 * 7-day trial is the day it starts, so there is no "we'll remind you" here.
 */
export function TrialSteps() {
  const end = new Date()
  end.setDate(end.getDate() + TRIAL_DAYS)
  const date = end.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
  return <ol className="trial-steps" aria-label="If you start your free trial today">
    <li><strong>Today: $0</strong>Everything unlocked. You add a card, and nothing is charged.</li>
    <li><strong>Any day before {date}</strong>Cancel in your account and pay nothing. Akyu’s settings show the days left.</li>
    <li><strong>{date}: first payment</strong>{plans.map(p => `$${p.amount} a ${p.period}`).join(' or ')}, plus any tax, if you stay.</li>
  </ol>
}
