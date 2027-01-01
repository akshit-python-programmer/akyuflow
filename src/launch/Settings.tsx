/** The settings page: the Google profile, past payments with their invoices, signing out
 * everywhere, and deleting the account. Each action asks the function, which checks the
 * ID token and only ever touches this account. */
import { useEffect, useState } from 'react'
import { siteHref } from '../lib/audience'
import type { GoogleSession, Member } from './auth'
import { deleteAccount, downloadInvoice, payments, signOutEverywhere, type Payment } from './billing'
import { longDate, money, notice, shortDate } from './words'

type Act = (job: () => Promise<void>) => Promise<void>

const PAID: Record<string, string> = {
  succeeded: 'Paid',
  processing: 'Processing',
  failed: 'Failed',
  cancelled: 'Cancelled',
  requires_customer_action: 'Waiting',
  requires_payment_method: 'Failed',
}

function Profile({ member }: { member: Member }) {
  const [photo, setPhoto] = useState(Boolean(member.photoURL))
  const name = member.displayName || member.email || 'You'
  return <section className="settings-block" aria-labelledby="profile">
    <h2 id="profile" className="pixel">Profile</h2>
    <div className="profile">
      {photo && member.photoURL
        ? <img className="profile-photo" src={member.photoURL} alt="" width={64} height={64}
            referrerPolicy="no-referrer" onError={() => setPhoto(false)} />
        : <span className="profile-photo profile-letter" aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>}
      <div>
        <p className="profile-name">{member.displayName || 'Google account'}</p>
        <p className="profile-email">{member.email}</p>
      </div>
    </div>
    <p className="small soft">Your name and photo come from your Google account. Change them at Google and they update here the next time you sign in.</p>
  </section>
}

function History({ member, act, busy }: { member: Member; act: Act; busy: boolean }) {
  const [list, setList] = useState<Payment[]>()
  const [failed, setFailed] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    setFailed('')
    payments(member).then(found => { if (live) setList(found) }).catch(e => { if (live) setFailed(notice(e)) })
    return () => { live = false }
  }, [member, attempt])

  return <section className="settings-block" aria-labelledby="history">
    <h2 id="history" className="pixel">Billing history</h2>
    {failed ? <p>{failed} <button className="text-action" onClick={() => setAttempt(n => n + 1)}>Try again</button></p>
      : !list ? <p className="soft">Loading your payments…</p>
      : list.length === 0 ? <p className="soft">No payments yet. A free trial has no payment until it ends.</p>
      : <div className="table-scroll"><table className="payments">
          <thead><tr><th scope="col">Date</th><th scope="col">Amount</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Invoice</span></th></tr></thead>
          <tbody>{list.map(payment => <tr key={payment.id}>
            <td>{shortDate(payment.date)}</td>
            <td>{money(payment.amount, payment.currency)}</td>
            <td>{payment.refunded ? 'Refunded' : PAID[payment.status] ?? payment.status}</td>
            <td>{payment.has_invoice && payment.status === 'succeeded' &&
              <button className="text-action" disabled={busy} onClick={() => void act(() => downloadInvoice(member, payment.id))}>
                Invoice<span className="sr-only"> for {longDate(payment.date)}</span> (PDF)
              </button>}</td>
          </tr>)}</tbody>
        </table></div>}
    <p className="small soft">To change your card, switch plan or cancel, use Manage billing on your account page.</p>
  </section>
}

function SignOutEverywhere({ member, session, act, busy }: { member: Member; session: GoogleSession; act: Act; busy: boolean }) {
  const [asking, setAsking] = useState(false)
  return <section className="settings-block" aria-labelledby="everywhere">
    <h2 id="everywhere" className="pixel">Sign out everywhere</h2>
    <p>Ends every Akyu sign-in with this Google account: other browsers, other computers and the desktop app. Useful if you signed in on a computer that is not yours.</p>
    {!asking
      ? <button className="btn btn--small" disabled={busy} onClick={() => setAsking(true)}><span className="btn__face">Sign out everywhere</span></button>
      : <div className="confirm" role="group" aria-label="Confirm signing out everywhere">
          <p>Sign out on every device now? You can sign in again any time.</p>
          <div className="confirm-actions">
            <button className="btn btn--small" disabled={busy} onClick={() => void act(async () => {
              await signOutEverywhere(member)
              await session.signOut()
              window.location.replace(siteHref('login/'))
            })}><span className="btn__face">{busy ? 'Signing out…' : 'Yes, sign out everywhere'}</span></button>
            <button className="text-action" disabled={busy} onClick={() => setAsking(false)}>Cancel</button>
          </div>
        </div>}
  </section>
}

function DeleteAccount({ member, session, act, busy, deleted }: {
  member: Member; session: GoogleSession; act: Act; busy: boolean; deleted: () => void
}) {
  const [typed, setTyped] = useState('')
  const email = (member.email ?? '').trim()
  const matches = email !== '' && typed.trim().toLowerCase() === email.toLowerCase()
  return <section className="settings-block danger-zone" aria-labelledby="delete">
    <h2 id="delete" className="pixel">Delete my account</h2>
    <p>This deletes your Akyu account and what Akyu keeps for it online: your plan, usage, and the tasks, calendar and settings synced to your account. Any subscription is cancelled first, so nothing more is charged. It cannot be undone. What is saved on your computer stays there until you remove Akyu.</p>
    <p className="small soft">Dodo Payments, who handle billing, keep their own records of past payments. A short fingerprint of your email is kept so the free trial cannot be claimed again.</p>
    <label className="confirm-label" htmlFor="confirm-email">Type <strong>{email || 'your email'}</strong> to confirm</label>
    <input id="confirm-email" className="field" type="email" autoComplete="off" spellCheck={false}
      value={typed} onChange={event => setTyped(event.target.value)} disabled={busy || !email} />
    <button className="btn danger" disabled={busy || !matches} onClick={() => void act(async () => {
      // The function asks for a fresh Google sign-in, so a borrowed browser tab cannot do this.
      await session.reauthenticate()
      await deleteAccount(member, typed.trim())
      deleted()
      await session.signOut().catch(() => {})
    })}><span className="btn__face">{busy ? 'Deleting…' : 'Delete my account'}</span></button>
    <p className="small soft">Google will ask you to sign in once more before anything is deleted.</p>
  </section>
}

export function Settings({ member, session, act, busy, deleted }: {
  member: Member; session: GoogleSession; act: Act; busy: boolean; deleted: () => void
}) {
  return <>
    <Profile member={member} />
    <History member={member} act={act} busy={busy} />
    <SignOutEverywhere member={member} session={session} act={act} busy={busy} />
    <DeleteAccount member={member} session={session} act={act} busy={busy} deleted={deleted} />
  </>
}
