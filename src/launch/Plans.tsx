import { plans, TRIAL_DAYS, type PlanKey } from './config'
import './launch.css'

/** What a year saves against twelve monthly payments, and what it comes to per month. */
const monthly = plans.find((p) => p.period === 'month')
const yearly = plans.find((p) => p.period === 'year')
export const YEARLY_SAVING = monthly && yearly ? monthly.amount * 12 - yearly.amount : 0
export const YEARLY_PER_MONTH = yearly ? (yearly.amount / 12).toFixed(2) : ''
export const YEARLY_SAVING_PERCENT = monthly && yearly
  ? Math.round(YEARLY_SAVING / (monthly.amount * 12) * 100)
  : 0

/** The two plans. `trial` says whether checkout starts with the free trial: the buttons then
 * say so, and otherwise say plainly that the plan starts (and charges) today. */
export function Plans({ choose, busy, trial, selected }: {
  choose: (plan: PlanKey) => void
  busy?: boolean
  trial: boolean
  selected?: PlanKey
}) {
  return <div className="plan-grid">{plans.map(plan => {
    const best = plan.period === 'year'
    return <article className="plan-card" data-best={best ? '' : undefined}
      data-selected={selected === plan.key ? '' : undefined} key={plan.key}>
      {best && <p className="plan-badge pixel">Best value · Save {YEARLY_SAVING_PERCENT}%</p>}
      <h2 className="pixel">{plan.name}</h2>
      <p className="plan-price"><strong>${plan.amount}</strong><span> / {plan.period}</span></p>
      <p>{best
        ? `$${YEARLY_PER_MONTH} a month, billed yearly. Save $${YEARLY_SAVING}.`
        : 'Month to month. Cancel anytime.'}</p>
      {trial && <p className="plan-trial">{TRIAL_DAYS} days free, then ${plan.amount} a {plan.period}</p>}
      <button type="button" className="btn" disabled={busy} onClick={() => choose(plan.key)}>
        <span className="btn__face">{trial ? `Start ${TRIAL_DAYS}-day free trial` : `Choose ${plan.name.toLowerCase()}`}</span>
      </button>
    </article>
  })}</div>
}
