/** Dates, money and plan sentences for the account pages, in one place so they agree. */
import type { Entitlement } from './billing'

/** "10 December 2026" in the reader's own way of writing dates. */
export function longDate(iso: string | null | undefined): string {
  if (!iso) return ''
  const when = new Date(iso)
  return Number.isNaN(when.getTime()) ? '' : when.toLocaleDateString(undefined, { dateStyle: 'long' })
}

/** "10 Dec 2026", for tables. */
export function shortDate(iso: string): string {
  const when = new Date(iso)
  return Number.isNaN(when.getTime()) ? '' : when.toLocaleDateString(undefined, { dateStyle: 'medium' })
}

/** Days left, counted up: a trial that ends later today still has 1 day, never 0 while it runs. */
export function daysLeft(iso: string | null | undefined, now = Date.now()): number {
  if (!iso) return 0
  const ms = new Date(iso).getTime() - now
  return ms > 0 ? Math.ceil(ms / 86_400_000) : 0
}

/** 900, "USD" -> "$9.00" (Dodo gives amounts in the smallest unit). */
export function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount / 100)
  } catch {
    return `${(amount / 100).toFixed(2)} ${currency}`
  }
}

/** "$9 a month" or "₹199 a month" for the plan in force, or '' when the server did not say. */
export function planPrice(access: Entitlement): string {
  const cost = access.price ?? (access.price_usd != null ? `$${access.price_usd}` : '')
  return cost && access.per ? `${cost} a ${access.per}` : ''
}

export function planName(access: Entitlement): string {
  if (access.plan === 'founding') return 'Founding member'
  if (access.plan_key === 'pro_yearly') return 'Akyu Pro · yearly'
  if (access.plan_key === 'pro_monthly') return 'Akyu Pro · monthly'
  return 'Akyu Pro'
}

/** The error text worth showing: Akyu's own messages are written for people; anything else
 * (a dropped connection, a timeout, a Firebase error) gets a calm general line. */
export function notice(error: unknown): string {
  if (error instanceof Error && (error.name === 'Error' || error.name === 'ApiError')) return error.message
  return 'Connection interrupted. Please try again.'
}

/** "1 day" or "5 days". */
export const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
