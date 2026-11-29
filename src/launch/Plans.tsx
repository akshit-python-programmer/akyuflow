import { plans, type PlanKey } from './config'
import './launch.css'

/** What a year saves against twelve monthly payments, and what it comes to per month. */
const monthly = plans.find((p) => p.period === 'month')
const yearly = plans.find((p) => p.period === 'year')
export const YEARLY_SAVING = monthly && yearly ? monthly.amount * 12 - yearly.amount : 0
export const YEARLY_PER_MONTH = yearly ? (yearly.amount / 12).toFixed(2) : ''
export const YEARLY_SAVING_PERCENT = monthly && yearly
  ? Math.round(YEARLY_SAVING / (monthly.amount * 12) * 100)
  : 0

export function Plans({ choose, available, busy }: {
  choose: (plan: PlanKey) => void
  available: (plan: PlanKey) => boolean
  busy?: boolean
}) {
  return <div className="plan-grid">{plans.map(plan => {
    const best = plan.period === 'year'
    return <article className="plan-card" data-best={best ? '' : undefined} key={plan.key}>
      {best && <p className="plan-badge pixel">Best value · Save {YEARLY_SAVING_PERCENT}%</p>}
      <h2 className="pixel">{plan.name}</h2>
      <p className="plan-price"><strong>${plan.amount}</strong><span> / {plan.period}</span></p>
      <p>{best
        ? `$${YEARLY_PER_MONTH} a month, billed yearly. Save $${YEARLY_SAVING}.`
        : 'Month to month. Cancel anytime.'}</p>
      <button type="button" className="btn" disabled={busy || !available(plan.key)} onClick={() => choose(plan.key)}>
        <span className="btn__face">{available(plan.key) ? `Choose ${plan.name.toLowerCase()}` : busy ? 'Checking…' : 'Unavailable right now'}</span>
      </button>
    </article>
  })}</div>
}
