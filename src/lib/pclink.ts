import { pcLinkApi } from '../launch/config'
import { site } from '../site.config'
import { visitorSource } from './utm'

/** Where the email leads: the home page, which offers the Store and the free trial on a computer. */
export const PC_PAGE = 'https://akyu.life/'

export type PcLinkResult =
  | { ok: true }
  /** `saved`: the email service failed, but the address reached us to send by hand. */
  | { ok: false; message: string; saved?: boolean }

const FAILED = "We couldn't send the email. Try again, or copy the link."

type Ask = { email: string; news: boolean; placement: string; company: string }

/** Wakes the function while the visitor is still typing, so pressing the button is quick. */
let warmed = false
export function warmPcLink() {
  if (warmed) return
  warmed = true
  fetch(pcLinkApi, { mode: 'no-cors' }).catch(() => {})
}

async function send(ask: Ask): Promise<{ sent: boolean; code?: string; message?: string }> {
  try {
    const response = await fetch(pcLinkApi, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...ask, source: visitorSource() }),
      signal: AbortSignal.timeout(12000),
    })
    const answer = await response.json().catch(() => null)
    if (response.ok && answer?.sent === true) return { sent: true }
    return { sent: false, code: answer?.error?.code, message: answer?.error?.message }
  } catch {
    return { sent: false }
  }
}

/** The backup: puts the address in our own inbox (through the contact form's service), so
 * nobody who asked is lost when the email service or the function is down. */
async function keepByHand(ask: Ask): Promise<boolean> {
  const body = new FormData()
  for (const [name, value] of Object.entries(site.contact.extraFields)) body.set(name, value)
  body.set('subject', 'SEND BY HAND: an Akyu link email failed')
  body.set('email', ask.email)
  body.set('message', `Send ${PC_PAGE} to ${ask.email}. News: ${ask.news ? 'yes' : 'no'}. Asked on: ${ask.placement}.`)
  try {
    const response = await fetch(site.contact.endpoint, {
      method: 'POST',
      body,
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    })
    const answer = await response.json().catch(() => null)
    return response.ok && answer?.success === true
  } catch {
    return false
  }
}

/** Asks Akyu's function to email the link. `ok` means the email service accepted it. */
export async function requestPcLink(ask: Ask): Promise<PcLinkResult> {
  let result = await send(ask)
  // The function says nothing went out, so asking once more cannot send twice.
  if (result.code === 'not_sent' || result.code === 'server') result = await send(ask)
  if (result.sent) return { ok: true }
  const message = result.message || FAILED
  if (result.code === 'bad_email' || result.code === 'too_many') return { ok: false, message }
  return { ok: false, message, saved: await keepByHand(ask) }
}
