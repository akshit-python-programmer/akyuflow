import { price, useCurrency } from '../lib/currency'
import { plans, TRIAL_DAYS } from './config'
import { priceLine } from './offer'

/** "7 days free. Card needed, ₹0 today. Then ..." in the currency the page shows. */
export function PriceLine() {
  const currency = useCurrency()
  const [month, year] = plans.map(p => price(p.amount[currency], currency))
  return <>{priceLine(TRIAL_DAYS, price(0, currency), month, year)}</>
}
