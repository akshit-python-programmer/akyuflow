/** The account's plan, checkout, billing history and account routes, from Akyu's function.
 * The function checks the Firebase ID token on every call and only ever answers about this
 * account. A checkout return only triggers a fresh read: nothing on this side grants access. */
import type { Member } from './auth'
import type { Currency } from '../lib/currency'
import { accountApi, billingApi, type PlanKey } from './config'

export interface Entitlement {
  plan: 'free' | 'pro' | 'founding'
  status: string
  can_manage: boolean
  ends_at: string | null
  renews_at: string | null
  plans: { key: string; price_usd: number; per: string }[]
  trial_days: number
  trial_available: boolean
  in_trial: boolean
  trial_ends_at: string | null
  plan_key: 'pro_monthly' | 'pro_yearly' | 'founding' | null
  price: string | null // "₹199" or "$9": this subscription's own price
  price_usd: number | null
  per: 'month' | 'year' | null
}

export interface Payment {
  id: string
  date: string
  amount: number // the currency's smallest unit (cents)
  currency: string
  status: string
  refunded: boolean
  has_invoice: boolean
}

/** An answer the function refused, with its code (for example `trial_changed`). */
export class ApiError extends Error {
  constructor(message: string, readonly code: string, readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request(user: Member, url: string, body?: object) {
  const send = async (refresh: boolean) => fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${await user.getIdToken(refresh)}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  })
  let response = await send(false)
  if (response.status === 401) response = await send(true)
  if (!response.ok) {
    const issue = await response.json().catch(() => null)
    throw new ApiError(
      issue?.error?.message || 'Could not reach Akyu. Please try again.',
      String(issue?.error?.code || 'unavailable'),
      response.status,
    )
  }
  return response.json()
}

export const isPaid = (access?: Entitlement) => access?.plan === 'pro' || access?.plan === 'founding'

export async function entitlement(user: Member): Promise<Entitlement> {
  const result = await request(user, `${billingApi}/entitlement/`)
  if (!result || !['free', 'pro', 'founding'].includes(result.plan) || !Array.isArray(result.plans)) {
    throw new Error('Your plan could not be checked. Please try again.')
  }
  // An older function says nothing about trials: then there is none to show.
  return {
    ...result,
    trial_days: Number(result.trial_days) || 0,
    trial_available: result.trial_available === true,
    in_trial: result.in_trial === true,
    trial_ends_at: typeof result.trial_ends_at === 'string' ? result.trial_ends_at : null,
    plan_key: result.plan_key ?? null,
    price: typeof result.price === 'string' ? result.price : null,
    price_usd: typeof result.price_usd === 'number' ? result.price_usd : null,
    per: result.per === 'month' || result.per === 'year' ? result.per : null,
  }
}

function dodoLink(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Billing is unavailable. Please try again.')
  const url = new URL(value)
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.dodopayments.com')) {
    throw new Error('Billing is unavailable. Please try again.')
  }
  return url.href
}

/** A Dodo checkout for this account. `trial` is what the page offered: the function refuses
 * (ApiError `trial_changed`) when it decides otherwise, so the page never leads to a charge it
 * did not show. `currency` is what the page showed: rupees open the checkout for a buyer in India,
 * once the function has checked that Dodo has the rupee price. */
export async function checkoutLink(user: Member, plan: PlanKey, trial: boolean, currency: Currency): Promise<string> {
  const answer = await request(user, `${billingApi}/checkout/`, {
    plan, trial, source: 'website', ...(currency === 'INR' ? { country: 'IN' } : {}),
  })
  const url = dodoLink(answer.url)
  if (answer.website_checkout !== true || (answer.mode !== 'live_mode' && !import.meta.env.DEV)) {
    throw new Error('Checkout could not open. Please try again in a moment.')
  }
  return url
}

/** Dodo's page for changing the card, switching plan or cancelling. */
export async function portalLink(user: Member): Promise<string> {
  return dodoLink((await request(user, `${billingApi}/portal/`, {})).url)
}

export async function payments(user: Member): Promise<Payment[]> {
  const answer = await request(user, `${billingApi}/payments/`)
  return Array.isArray(answer?.payments)
    ? answer.payments.filter((p: Payment) => p && typeof p.id === 'string' && typeof p.amount === 'number')
    : []
}

/** Saves the invoice of one of this account's payments as a PDF file. */
export async function downloadInvoice(user: Member, paymentId: string): Promise<void> {
  const answer = await request(user, `${billingApi}/invoice/`, { payment_id: paymentId })
  if (typeof answer?.pdf_base64 !== 'string') throw new Error('That invoice could not be opened.')
  const bytes = Uint8Array.from(atob(answer.pdf_base64), ch => ch.charCodeAt(0))
  const file = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  const link = document.createElement('a')
  link.href = file
  link.download = `akyu-invoice-${paymentId.replace(/[^A-Za-z0-9_]/g, '')}.pdf`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(file), 10000)
}

/** Ends every sign-in of this account, on every PC and browser. */
export async function signOutEverywhere(user: Member): Promise<void> {
  await request(user, `${accountApi}/sign-out-everywhere/`, {})
}

/** Cancels any subscription that could still charge, erases the account's data and the account.
 * Needs a Google sign-in from the last five minutes (the page asks Google again first). */
export async function deleteAccount(user: Member, confirmEmail: string): Promise<void> {
  const answer = await request(user, `${accountApi}/delete/`, { confirm: confirmEmail })
  if (answer?.deleted !== true) throw new Error('The account could not be deleted. Please try again.')
}
