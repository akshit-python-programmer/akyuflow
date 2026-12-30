/**
 * Which currency the prices on the page are in. India has its own, lower prices in rupees;
 * everyone else pays in US dollars.
 *
 * The first guess is the computer's time zone, so nothing is asked of a location service. The
 * switch under the plans overrides it, and that choice is remembered in this browser. This only
 * decides what is shown: Dodo charges by the billing country, and its checkout has the final price.
 */
import { useSyncExternalStore } from 'react'

export type Currency = 'USD' | 'INR'

const KEY = 'akyu.currency'
const INDIAN_ZONES = ['Asia/Kolkata', 'Asia/Calcutta'] // the same place, new name and old

function firstGuess(): Currency {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'INR' || saved === 'USD') return saved
  } catch {
    /* storage is blocked: the time zone decides */
  }
  return INDIAN_ZONES.includes(Intl.DateTimeFormat().resolvedOptions().timeZone) ? 'INR' : 'USD'
}

let current = firstGuess()
const listeners = new Set<() => void>()

function subscribe(changed: () => void) {
  listeners.add(changed)
  return () => {
    listeners.delete(changed)
  }
}

/** Shows every price on the page in this currency, and remembers it for the next page. */
export function setCurrency(currency: Currency) {
  current = currency
  try {
    localStorage.setItem(KEY, currency)
  } catch {
    /* storage is blocked: it holds for this page */
  }
  listeners.forEach((changed) => changed())
}

export function useCurrency(): Currency {
  return useSyncExternalStore(subscribe, () => current)
}

/** "$9", "$5.75", "₹1,499": cents only when there are some, and whole rupees always. */
export function price(amount: number, currency: Currency): string {
  if (currency === 'INR') return `₹${Math.round(amount).toLocaleString('en-IN')}`
  return `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`
}
