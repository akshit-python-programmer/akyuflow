/** Every word and date in the plan chooser, in one place with no page around it, so the tests in
 * tests/offer.test.mjs can hold it to what checkout really does. */

/** signed_out: we don't know yet. trial: this account can have the free trial. no_trial: it can't. */
export type Viewer = 'signed_out' | 'trial' | 'no_trial'

export interface OfferInput {
  viewer: Viewer
  planName: string // "Monthly"
  period: 'month' | 'year'
  cost: string // "₹199", as the page shows it
  zero: string // "₹0"
  trialDays: number
  now: Date
  /** Only true while the reminder email is really being sent (site.reminderEmail). */
  reminder: boolean
  /** Banks in India need notice before a payment, so it can land up to three days after the date. */
  rupees?: boolean
}

export interface Offer {
  button: string
  next: string // the line under the button ('' for none)
  dates: { title: string; text: string }[] // empty when there is no trial to describe
}

export function offer({ viewer, planName, period, cost, zero, trialDays, now, reminder, rupees }: OfferInput): Offer {
  if (viewer === 'no_trial') {
    return { button: `Start ${planName.toLowerCase()} today, ${cost}`, next: '', dates: [] }
  }
  const end = new Date(now)
  end.setDate(end.getDate() + trialDays)
  const date = end.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })
  return {
    button: viewer === 'trial' ? 'Continue to checkout' : 'Continue with Google',
    next: `Next: add a card. ${zero} today.`,
    dates: [
      { title: `Today: ${zero}`, text: 'Everything unlocked. You add a card, and nothing is charged.' },
      {
        title: `Any day before ${date}`,
        text: 'Cancel in your account and pay nothing. Akyu’s settings show the days left.'
          + (reminder ? ' We’ll email you two days before.' : ''),
      },
      { title: `${date}: first payment`, text: `${cost} a ${period}, plus any tax, if you stay.`
        + (rupees ? ' Your bank may take up to three days to collect it.' : '') },
    ],
  }
}

/** The plan selected when the page opens: the one the link names, otherwise Monthly. */
export function firstPlan(value: string | null): 'pro_monthly' | 'pro_yearly' {
  return value === 'pro_yearly' ? 'pro_yearly' : 'pro_monthly'
}

/** The line under the home page's main buttons: the card is mentioned before the first click. */
export function priceLine(trialDays: number, zero: string, month: string, year: string): string {
  return `${trialDays} days free. Card needed, ${zero} today. Then ${month} a month or ${year} a year. Cancel anytime.`
}
