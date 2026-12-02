/** Personal messages from Akyu, written in the admin panel and read here after sign-in.
 * The `inbox` function (akyu-admin repository) checks the same Firebase ID token as billing and
 * only ever returns this person's own messages. */
import type { Member } from './auth'
import { inboxApi } from './config'

export interface InboxNotice {
  id: string
  title: string
  body: string
  link: string
  kind: 'info' | 'success' | 'warning' | 'billing' | 'update'
  show_at: string
  read_at: string | null
}

async function send(user: Member, route: string, body?: object) {
  const call = async (refresh: boolean) => fetch(`${inboxApi}/${route}`, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${await user.getIdToken(refresh)}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
  })
  let response = await call(false)
  if (response.status === 401) response = await call(true)
  if (!response.ok) throw new Error(`inbox ${response.status}`)
  return response.json()
}

export async function inbox(user: Member): Promise<InboxNotice[]> {
  const answer = await send(user, '')
  return Array.isArray(answer?.notices) ? answer.notices.filter((n: InboxNotice) => n && typeof n.id === 'string' && typeof n.title === 'string') : []
}

export const markRead = (user: Member, ids: string[]) => send(user, 'read', { ids })
export const dismiss = (user: Member, id: string) => send(user, 'dismiss', { id })

/** Only an https address is ever opened, whatever the server sent. */
export function safeLink(link: string) {
  try {
    const url = new URL(link)
    return url.protocol === 'https:' ? url.href : ''
  } catch { return '' }
}
