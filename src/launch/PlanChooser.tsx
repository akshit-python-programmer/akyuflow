import { useId } from 'react'
import { price, useCurrency } from '../lib/currency'
import { site } from '../site.config'
import { plans, sale, saleOn, TRIAL_DAYS, type PlanKey } from './config'
import { GoogleMark } from './GoogleMark'
import { offer, type Viewer } from './offer'
import './launch.css'

/** The plans as one choice with one button, on the home page and the pricing page. The words and
 * dates come from offer.ts and follow the selected plan. `label` and `next` replace the button's
 * text and the line under it, for a page where something else happens first. `locked` holds the choice
 * still while checkout opens, so the page can't show one plan and open another. */
export function PlanChooser({ viewer, selected, select, go, busy, locked, label, next, google }: {
  viewer: Viewer
  selected: PlanKey
  select: (plan: PlanKey) => void
  go: () => void
  busy?: boolean
  locked?: boolean
  label?: string
  next?: string
  google?: boolean
}) {
  const currency = useCurrency()
  const id = useId()
  const cost = (plan: (typeof plans)[number]) => price(plan.amount[currency], currency)
  const [month, year] = plans
  const twelve = month.amount[currency] * 12
  const saved = Math.round((twelve - year.amount[currency]) / twelve * 100)
  const plan = plans.find(p => p.key === selected) ?? month
  const words = offer({
    viewer, planName: plan.name, period: plan.period, cost: cost(plan), zero: price(0, currency),
    trialDays: TRIAL_DAYS, now: new Date(), reminder: site.reminderEmail, rupees: currency === 'INR',
  })
  const under = next ?? words.next
  return <div className="chooser">
    <fieldset className="chooser-plans" disabled={locked}>
      <legend className="sr-only">Choose a plan</legend>
      {plans.map(p => {
        const yearly = p.period === 'year'
        const note = yearly && currency === 'USD' && saleOn()
        return <label className="chooser-plan" key={p.key}>
          <input type="radio" name={`${id}plan`} value={p.key} checked={p.key === plan.key} onChange={() => select(p.key)}
            aria-labelledby={`${id}${p.key}`} aria-describedby={note ? `${id}sale` : undefined} />
          <span className="chooser-words" id={`${id}${p.key}`}>
            <span className="chooser-name">{p.name}{yearly && <span className="chooser-save">, save {saved}%</span>}</span>{' '}
            <span className="chooser-price"><strong>{cost(p)}</strong> a {p.period}</span>
          </span>
          {note && <span className="plan-sale" id={`${id}sale`}>
            <strong>New Year price until {sale.lastDay}.</strong> After that it’s {price(sale.after, 'USD')} a year. Start by then and you keep {cost(p)} when it renews.
          </span>}
        </label>
      })}
    </fieldset>
    {words.dates.length > 0 && <ol className="trial-steps" aria-label="If you start your free trial today">
      {words.dates.map(d => <li key={d.title}><strong>{d.title}</strong>{d.text}</li>)}
    </ol>}
    <button type="button" className="btn chooser-go" disabled={busy} onClick={go}>
      <span className="btn__face">{google && <GoogleMark />}{label ?? words.button}</span>
    </button>
    {under && <p className="chooser-next small">{under}</p>}
  </div>
}
