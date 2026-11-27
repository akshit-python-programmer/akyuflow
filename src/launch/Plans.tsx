import { plans, type PlanKey } from './config'
import './launch.css'

export function Plans({ choose, available, busy }: {
  choose: (plan: PlanKey) => void
  available: (plan: PlanKey) => boolean
  busy?: boolean
}) {
  return <div className="plan-grid">{plans.map(plan => <article className="plan-card" key={plan.key}>
    <h2 className="pixel">{plan.name}</h2>
    <p className="plan-price"><strong>${plan.amount}</strong><span> / {plan.period}</span></p>
    <p>{plan.period === 'year' ? 'Save $39 over twelve monthly payments.' : 'One month at a time.'}</p>
    <button type="button" className="btn" disabled={busy || !available(plan.key)} onClick={() => choose(plan.key)}>
      <span className="btn__face">{available(plan.key) ? `Choose ${plan.name.toLowerCase()}` : 'Coming at launch'}</span>
    </button>
  </article>)}</div>
}
