import { price, useCurrency, type Currency } from '../lib/currency'
import { plans, sale, saleOn, TRIAL_DAYS, type PlanKey } from './config'
import './launch.css'

/** What the yearly plan comes to per month, and what it saves against twelve monthly payments. */
export function yearly(currency: Currency) {
  const year = plans[1].amount[currency]
  const months = plans[0].amount[currency] * 12
  return {
    perMonth: price(year / 12, currency),
    saving: price(months - year, currency),
    percent: Math.round((months - year) / months * 100),
  }
}

/** The two plans. `trial` says whether checkout starts with the free trial: the buttons then
 * say so, and otherwise say plainly that the plan starts (and charges) today. */
export function Plans({ choose, busy, trial, selected }: {
  choose: (plan: PlanKey) => void
  busy?: boolean
  trial: boolean
  selected?: PlanKey
}) {
  const currency = useCurrency()
  const year = yearly(currency)
  return <div className="plan-grid">{plans.map(plan => {
    const best = plan.period === 'year'
    const cost = price(plan.amount[currency], currency)
    return <article className="plan-card" data-best={best ? '' : undefined}
      data-selected={selected === plan.key ? '' : undefined} key={plan.key}>
      {best && <p className="plan-badge pixel">Best value · Save {year.percent}%</p>}
      <h2 className="pixel">{plan.name}</h2>
      <p className="plan-price"><strong>{cost}</strong><span> / {plan.period}</span></p>
      <p>{best
        ? `${year.perMonth} a month, billed yearly. Save ${year.saving}.`
        : 'Month to month. Cancel anytime.'}</p>
      {best && currency === 'USD' && saleOn() && <p className="plan-sale">
        <strong>New Year price until {sale.lastDay}.</strong> After that it’s {price(sale.after, 'USD')} a year. Start by then and you keep {cost} when it renews.
      </p>}
      {trial && <p className="plan-trial">{TRIAL_DAYS} days free, then {cost} a {plan.period}</p>}
      <button type="button" className="btn" disabled={busy} onClick={() => choose(plan.key)}>
        <span className="btn__face">{trial ? 'Start free trial' : `Choose ${plan.name.toLowerCase()}`}</span>
      </button>
    </article>
  })}</div>
}
