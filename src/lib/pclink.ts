import { pcLinkApi } from '../launch/config'
import { visitorSource } from './utm'

/** Where the email leads: the home page, which offers the Store and the free trial on a computer. */
export const PC_PAGE = 'https://akyu.life/'

export type PcLinkResult = { ok: true } | { ok: false; message: string }

const FAILED = "We couldn't send the email. Try again, or copy the link."

/** Asks Akyu's function to email the link. `ok` means the email service accepted it. */
export async function requestPcLink(ask: {
  email: string
  news: boolean
  placement: string
  company: string
}): Promise<PcLinkResult> {
  try {
    const response = await fetch(pcLinkApi, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...ask, source: visitorSource() }),
      signal: AbortSignal.timeout(20000),
    })
    const answer = await response.json().catch(() => null)
    if (response.ok && answer?.sent === true) return { ok: true }
    const message = answer?.error?.message
    return { ok: false, message: typeof message === 'string' && message ? message : FAILED }
  } catch {
    return { ok: false, message: FAILED }
  }
}
