/** Read the same verified entitlement as Windows. A checkout return only triggers a fresh read. */
import type { Member } from './auth'
import { billingApi, type PlanKey } from './config'

export interface Entitlement {
  plan: 'free' | 'pro' | 'founding'
  status: string
  can_manage: boolean
  ends_at: string | null
  renews_at: string | null
  plans: { key: string; price_usd: number; per: string }[]
}

async function request(user: Member, route: string, body?: object) {
  const send = async (refresh: boolean) => fetch(`${billingApi}/${route}/`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${await user.getIdToken(refresh)}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(15000),
  })
  let response = await send(false)
  if (response.status === 401) response = await send(true)
  if (!response.ok) {
    const issue = await response.json().catch(() => null)
    throw new Error(issue?.error?.message || 'Could not reach Akyu billing. Please try again.')
  }
  return response.json()
}

export async function entitlement(user: Member): Promise<Entitlement> {
  const result = await request(user, 'entitlement')
  if (!result || !['free', 'pro', 'founding'].includes(result.plan) || !Array.isArray(result.plans)) {
    throw new Error('Your plan could not be checked. Please try again.')
  }
  return result
}

export async function billingLink(user: Member, plan?: PlanKey): Promise<string> {
  const answer = plan
    ? await request(user, 'checkout', { plan, source: 'website' })
    : await request(user, 'portal', {})
  if (typeof answer.url !== 'string') throw new Error('Billing is unavailable. Please try again.')
  const url = new URL(answer.url)
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.dodopayments.com') ||
      (plan && (answer.website_checkout !== true || (answer.mode !== 'live_mode' && !import.meta.env.DEV)))) {
    throw new Error('Checkout could not open. Please try again in a moment.')
  }
  return url.href
}
