import { useEffect, useRef, useState } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import { SiteLinks } from '../components/SiteLinks'
import { audienceHref } from '../lib/audience'
import { googleSession, type GoogleSession, type Member } from './auth'
import { billingLink, entitlement, type Entitlement } from './billing'
import { downloadUrl, plans, type PlanKey } from './config'
import { Plans } from './Plans'
import './launch.css'

export type Page = 'login' | 'account' | 'pricing' | 'download' | 'return'
const root = document.getElementById('root')!.dataset.root || '../'
const href = (path: string) => audienceHref(root + path)
const selected = plans.find(p => p.key === new URLSearchParams(location.search).get('plan'))
const nextPage = new URLSearchParams(location.search).get('next') === 'download' ? 'download/' : selected ? 'pricing/?plan=' + selected.key : 'account/'

function Desk() {
  return <figure className="desk">
    <div className="desk-window">
      <div className="desk-bar"><span className="pixel">akyu.exe</span><i aria-hidden="true">—　□</i></div>
      <div className="desk-view">
        <div className="desk-bubble pixel">One thing at a time.</div>
        <GhostSprite anim="idle" className="desk-ghost" label="Akyu, the mint pixel ghost" />
      </div>
      <figcaption className="desk-status"><span><i /> Focus timer</span><span className="pixel">25:00</span></figcaption>
    </div>
  </figure>
}

function notice(error: unknown) {
  return error instanceof Error && !('code' in error) && error.name === 'Error'
    ? error.message : 'Connection interrupted. Please try again.'
}

export function LaunchApp({ page }: { page: Page }) {
  const [session, setSession] = useState<GoogleSession>()
  const [member, setMember] = useState<Member | null | undefined>()
  const [authFailed, setAuthFailed] = useState(false)
  const [authAttempt, setAuthAttempt] = useState(0)
  const [access, setAccess] = useState<Entitlement>()
  const [refresh, setRefresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const active = useRef<Member | null>(null)
  const lock = useRef(false)
  const returned = page === 'return'
  const paid = access?.plan === 'pro' || access?.plan === 'founding'

  useEffect(() => {
    let mounted = true
    let stop: (() => void) | undefined
    const failed = () => { if (mounted) setAuthFailed(true) }
    googleSession().then(api => {
      if (!mounted) return
      setSession(api)
      stop = api.watch(user => {
        active.current = user
        setMember(user)
        setAccess(undefined)
        setAuthFailed(false)
        setError('')
        if (user && page === 'login') window.location.replace(href(nextPage))
      }, failed)
    }).catch(failed)
    return () => { mounted = false; stop?.() }
  }, [page, authAttempt])

  useEffect(() => {
    if (!member || page === 'login') return
    let mounted = true
    let timer: number | undefined
    let tries = 0
    async function check(user: Member) {
      try {
        const state = await entitlement(user)
        if (!mounted) return
        setAccess(state)
        setError('')
        if (returned && state.plan === 'free' && ++tries < 12) timer = window.setTimeout(() => void check(user), 5000)
      } catch (e) { if (mounted) setError(notice(e)) }
    }
    void check(member)
    return () => { mounted = false; clearTimeout(timer) }
  }, [member, refresh, returned, page])

  async function act(job: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try { await job() } catch (e) {
      const code = (e as {code?: string})?.code
      if (code === 'auth/popup-blocked') setError('Allow pop-ups for this site, then try Google again.')
      else if (code === 'auth/unauthorized-domain') setError('Google sign-in is unavailable on this address. Contact Akyu support.')
      else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') setError(notice(e))
    } finally { lock.current = false; setBusy(false) }
  }

  function openBilling(plan?: PlanKey) {
    if (!member) {
      window.location.assign(href('login/' + (plan ? '?plan=' + plan : '')))
      return
    }
    void act(async () => {
      const url = await billingLink(member, plan)
      if (active.current?.uid === member.uid) window.location.assign(url)
    })
  }

  const signIn = <button className="btn google" type="button" disabled={!session || busy || authFailed || member === undefined}
    onClick={() => void act(async () => { await session!.signIn() })}>
    <span className="btn__face"><svg className="google-icon" viewBox="0 0 18 18" aria-hidden="true">
        <path fill="#4285F4" d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.482h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.909c1.702-1.567 2.683-3.875 2.683-6.615Z" />
        <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.957-2.18l-2.91-2.258c-.806.54-1.836.86-3.047.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A9 9 0 0 0 9 18Z" />
        <path fill="#FBBC05" d="M3.964 10.711a5.4 5.4 0 0 1 0-3.422V4.957H.957a9 9 0 0 0 0 8.086l3.007-2.332Z" />
        <path fill="#EA4335" d="M9 3.58c1.322 0 2.508.454 3.44 1.345l2.581-2.58C13.464.89 11.43 0 9 0A9 9 0 0 0 .957 4.957L3.964 7.29C4.672 5.162 6.656 3.58 9 3.58Z" />
      </svg>{busy ? 'Opening Google…' : 'Continue with Google'}</span>
  </button>
  const retry = <button className="text-action" onClick={() => { setError(''); setRefresh(n => n + 1) }}>Check again</button>
  const available = (key: PlanKey) => {
    if (!member) return true
    const offered = plans.find(p => p.key === key)!
    return Boolean((downloadUrl || import.meta.env.DEV) && access?.plans.some(p => p.key === key && p.price_usd === offered.amount && p.per === offered.period))
  }
  const showLogin = page === 'login' || (page !== 'pricing' && !member)
  const showPricing = page === 'pricing' && !paid
  const date = access?.ends_at || access?.renews_at
  return <div className="launch">
    <a className="skip" href="#main">Skip to content</a>
    <header className="launch-header"><div className="launch-nav">
      <a className="launch-brand pixel" href={href('landing/')}><GhostSprite unit={2} /> akyu</a>
      <nav aria-label="Main navigation"><a href={href('landing/')}>Meet Akyu</a><a href={href('pricing/')}>Plans</a>
        {member && <a href={href('account/')}>Account</a>}</nav>
    </div></header>
    <main id="main" className={showLogin ? 'login-layout' : 'account-layout'}>
      {showLogin ? <><Desk /><section className="login-copy">
        <h1>{page === 'return' ? 'Check your purchase.' : 'Welcome to Akyu.'}</h1>
        <p>Sign in with the Google account you’ll use with your little ghost on Windows.</p>
        {signIn}
        <p className="legal-line">By continuing, you agree to the <a href={href('terms/')}>terms</a> and acknowledge the <a href={href('privacy/')}>privacy policy</a>.</p>
        <div className="login-divider" /><a className="launch-link" href={href('landing/')}>Meet your desktop ghost <span aria-hidden="true">↗</span></a>
      </section></> : <section className="account-panel">
        <GhostSprite unit={3} anim={paid ? 'celebrateSmall' : 'idle'} then="idle" />
        {showPricing ? <>
          <h1>Pick your plan.</h1>
          <p>Both plans include the Windows app, focus timer, day planner and Akyu assistant.</p>
          {selected && member && <p className="small">You selected {selected.name.toLowerCase()}. Confirm your choice below to continue to checkout.</p>}
          {member && !access && !error && <p className="small" role="status">Checking your account…</p>}
          {member && !downloadUrl && !import.meta.env.DEV && <p className="small">Subscriptions open when the Windows installer is ready. <a href={href('landing/#waitlist')}>Get the launch email</a>.</p>}
          <Plans choose={openBilling} available={available} busy={busy || member === undefined} />
          <p className="small soft">Prices in USD. Each plan renews automatically. Manage or cancel in your account. Taxes are shown at checkout.</p>
        </> : member && <>
          <h1>{page === 'download' ? 'Akyu for Windows.' : returned && !paid ? 'Checking your purchase.' : 'Your Akyu account.'}</h1>
          <p className="member-email">Signed in as <strong>{member.email || 'a Google user'}</strong></p>
          <div className="account-status" aria-live="polite"><h2 className="pixel">{!access ? 'Checking your plan…' : paid ? 'Your plan is active' : returned ? 'Waiting for confirmation' : 'No active plan'}</h2>
          <p>{paid ? 'Open Akyu on Windows and sign in with this same Google account.' : returned ? 'Payment confirmation can take a moment. You can check again here or return to your account later.' : access ? 'Choose a plan to use Akyu on your desktop.' : 'Connecting to Akyu billing.'}</p>
          {paid && date && <p>{access?.ends_at ? 'Access ends' : 'Next renewal'} {new Date(date).toLocaleDateString(undefined, { dateStyle: 'long' })}.</p>}
          {paid && (page !== 'download' ? <a className="btn" href={href('download/')}><span className="btn__face">Get the Windows app</span></a>
            : downloadUrl ? <a className="btn" href={downloadUrl}><span className="btn__face">Download for Windows</span></a>
            : <p>The Windows installer will appear here when the release is available.</p>)}
          {access && !paid && !returned && <a className="btn" href={href('pricing/')}><span className="btn__face">See plans</span></a>}
          </div>
          <div className="account-actions">{retry}{access?.can_manage && <button disabled={busy} onClick={() => openBilling()} className="text-action">Manage billing</button>}</div>
        </>}
      </section>}
      <div className="launch-feedback" aria-live="polite">
        {authFailed && <>Google sign-in could not connect. <button className="text-action" onClick={() => { setAuthFailed(false); setAuthAttempt(n => n + 1) }}>Retry Google sign-in</button></>}
        {error && <>{error} {member && page === 'pricing' && retry} <a href={href('contact/')}>Contact support</a></>}
      </div>
      {member && page !== 'login' && <button className="text-action sign-out" disabled={busy} onClick={() => void act(async () => {
        await session!.signOut()
        window.location.replace(href('login/'))
      })}>Sign out</button>}
      {!member && !showLogin && <a className="launch-link" href={href('login/')}>Already have Akyu? Sign in</a>}
    </main>
    <footer className="launch-footer"><div><span className="pixel">akyu</span><SiteLinks root={root} /></div></footer>
  </div>
}
