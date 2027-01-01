import { setCurrency, useCurrency } from '../lib/currency'
import './CurrencySwitch.css'

/** What the prices are in, and a way to the other currency for anyone the time zone got wrong. */
export function CurrencySwitch({ disabled }: { disabled?: boolean }) {
  const rupees = useCurrency() === 'INR'
  return (
    <p className="currency small">
      <span aria-live="polite">
        {rupees ? 'Prices in rupees, for a billing address in India.' : 'Prices in US dollars.'}
      </span>{' '}
      <button type="button" className="currency__switch" disabled={disabled} onClick={() => setCurrency(rupees ? 'USD' : 'INR')}>
        {rupees ? 'Not in India? See prices in US dollars' : 'In India? See prices in rupees'}
      </button>
    </p>
  )
}
