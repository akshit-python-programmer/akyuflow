/** The sign-in, account, settings, pricing, download and checkout-return pages. Each is its own
 * HTML file; `page` (from data-page) says which one this is. */
import { useEffect, useRef, useState } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import { CopyLink } from '../components/CopyLink'
import { CurrencySwitch } from '../components/CurrencySwitch'
import { SiteLinks } from '../components/SiteLinks'
import { siteHref as href, SITE_ROOT as root } from '../lib/audience'
import { useCurrency } from '../lib/currency'
import { inAppBrowser, onMac, onPhone } from '../lib/device'
import { googleSession, type GoogleSession, type Member } from './auth'
import { ApiError, checkoutLink, entitlement, isPaid, portalLink, type Entitlement } from './billing'
import { billingApi, plans, TRIAL_DAYS, type PlanKey } from './config'
import { Plans } from './Plans'
import { TrialSteps } from './TrialSteps'
import { Inbox } from './Inbox'
import { PlanCard, AppButton, StoreLink } from './Account'
import { MacButton, MacSteps } from './MacApp'
import { Settings } from './Settings'
import { notice } from './words'
import './launch.css'

export type Page = 'login' | 'account' | 'settings' | 'pricing' | 'download' | 'return'
const query = new URLSearchParams(location.search)
const chosen = plans.find(p => p.key === query.get('plan'))?.key
// Dodo adds ?status= to the address it sends the buyer back to.
const paymentFailed = ['failed', 'cancelled'].includes(query.get('status') ?? '')
const nextPage = query.get('next') === 'download' ? 'download/' : chosen ? 'pricing/?plan=' + chosen : 'account/'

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

/** What to tell the person when something they started did not finish ('' for nothing). */
function explain(error: unknown): string {
  const code = (error as { code?: string })?.code
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return ''
  if (code === 'auth/popup-blocked') return 'Allow pop-ups for this site, then try Google again.'
  if (code === 'auth/unauthorized-domain') return 'Google sign-in is unavailable on this address. Contact Akyu support.'
  if (code === 'auth/user-mismatch') return 'Choose the same Google account you are signed in with.'
  return notice(error)
}

export function LaunchApp({ page }: { page: Page }) {
  const [session, setSession] = useState<GoogleSession>()
  const [member, setMember] = useState<Member | null | undefined>()
  const [authFailed, setAuthFailed] = useState(false)
  const [authAttempt, setAuthAttempt] = useState(0)
  const [access, setAccess] = useState<Entitlement>()
  const [refresh, setRefresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [leaving, setLeaving] = useState(false) // on the way to Dodo: keep every button off
  const [error, setError] = useState('')
  const [deleted, setDeleted] = useState(false)
  // The plan picked on the home page (pricing/?plan=) or on this page before signing in.
  const [wanted, setWanted] = useState<PlanKey | undefined>(page === 'pricing' ? chosen : undefined)
  const active = useRef<Member | null>(null)
  const lock = useRef(false)
  const autoCheckout = useRef(false)
  const currency = useCurrency()
  const returned = page === 'return'
  const paid = isPaid(access)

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
    if (!member || page === 'login' || deleted) return
    let mounted = true
    let timer: number | undefined
    let tries = 0
    async function check(user: Member) {
      try {
        const state = await entitlement(user)
        if (!mounted) return
        setAccess(state)
        setError('')
        // Quickly at first (the confirmation is usually seconds away), then every 5 seconds.
        if (returned && state.plan === 'free' && ++tries < 14) timer = window.setTimeout(() => void check(user), tries < 5 ? 2000 : 5000)
      } catch (e) { if (mounted) setError(notice(e)) }
    }
    void check(member)
    return () => { mounted = false; clearTimeout(timer) }
  }, [member, refresh, returned, page, deleted])

  async function act(job: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try { await job() } catch (e) { setError(explain(e)) } finally { lock.current = false; setBusy(false) }
  }

  /** Opens Dodo's checkout. `trial` is what this page showed; the function refuses if it decided
   * otherwise, and the page then reads the plan again so its buttons tell the truth. The currency
   * on the page goes along too, so a price in rupees never opens a checkout in dollars. */
  function checkout(user: Member, plan: PlanKey, trial: boolean) {
    void act(async () => {
      try {
        const url = await checkoutLink(user, plan, trial, currency)
        if (active.current?.uid !== user.uid) return
        setLeaving(true)
        window.location.assign(url)
      } catch (e) {
        if (e instanceof ApiError && e.code === 'already_paid') { window.location.replace(href('account/')); return }
        if (e instanceof ApiError && e.code === 'trial_changed') {
          setRefresh(n => n + 1)
          throw new Error(trial
            ? 'This Google account has already had a free trial or a plan, so the plans below start today. Choose one to continue.'
            : 'This account can start with the free trial after all. Choose a plan again to begin it.')
        }
        throw e
      }
    })
  }

  function choose(plan: PlanKey) {
    if (!member) {
      // The Google pop-up has to open straight from the click; checkout follows once the plan is read.
      setWanted(plan)
      autoCheckout.current = false
      void act(async () => { await session!.signIn() })
      return
    }
    if (access) checkout(member, plan, access.trial_available)
  }

  // The checkout function sleeps when unused: wake it while a visitor reads the prices.
  useEffect(() => {
    if (page === 'pricing') fetch(`${billingApi}/entitlement/`, { mode: 'no-cors' }).catch(() => {})
  }, [page])

  // Pricing, signed in, with a plan already picked: go straight to Dodo when that starts the
  // free trial the page offered. A checkout that charges today always waits for a click.
  useEffect(() => {
    if (page !== 'pricing' || !member || !access || busy || autoCheckout.current) return
    if (isPaid(access)) { window.location.replace(href('account/')); return }
    if (!wanted) return
    autoCheckout.current = true
    if (!access.trial_available) return
    // Without ?plan= in the address, coming back from Dodo with the Back button stays here.
    const address = new URL(location.href)
    address.searchParams.delete('plan')
    history.replaceState(null, '', address)
    checkout(member, wanted, true)
  }, [page, member, access, wanted, busy])

  // Back from Dodo, the browser may show this page as it was left: buttons off, "Opening…".
  useEffect(() => {
    const back = (event: PageTransitionEvent) => { if (event.persisted) setLeaving(false) }
    window.addEventListener('pageshow', back)
    return () => window.removeEventListener('pageshow', back)
  }, [])

  function manageBilling() {
    if (!member) return
    void act(async () => {
      const url = await portalLink(member)
      if (active.current?.uid === member.uid) window.location.assign(url)
    })
  }

  const off = busy || leaving
  const signInButton = (label = 'Continue with Google') => <button className="btn google" type="button"
    disabled={!session || off || authFailed || member === undefined}
    onClick={() => void act(async () => { await session!.signIn() })}>
    <span className="btn__face"><svg className="google-icon" viewBox="0 0 18 18" aria-hidden="true">
        <path fill="#4285F4" d="M17.64 9.205c0-.638-.057-1.252-.164-1.841H9v3.482h4.844a4.14 4.14 0 0 1-1.796 2.716v2.258h2.909c1.702-1.567 2.683-3.875 2.683-6.615Z" />
        <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.957-2.18l-2.91-2.258c-.806.54-1.836.86-3.047.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A9 9 0 0 0 9 18Z" />
        <path fill="#FBBC05" d="M3.964 10.711a5.4 5.4 0 0 1 0-3.422V4.957H.957a9 9 0 0 0 0 8.086l3.007-2.332Z" />
        <path fill="#EA4335" d="M9 3.58c1.322 0 2.508.454 3.44 1.345l2.581-2.58C13.464.89 11.43 0 9 0A9 9 0 0 0 .957 4.957L3.964 7.29C4.672 5.162 6.656 3.58 9 3.58Z" />
      </svg>{busy && !member ? 'Opening Google…' : label}</span>
  </button>
  const retry = <button className="text-action" onClick={() => { setError(''); setRefresh(n => n + 1) }}>Check again</button>
  // Account, settings and the checkout return need a sign-in; pricing and download do not.
  const showLogin = !deleted && (page === 'login' || (['account', 'settings', 'return'].includes(page) && !member))
  const offerTrial = member ? access?.trial_available ?? true : true // signed out: the offer; the function decides
  const wantedName = plans.find(p => p.key === wanted)?.name.toLowerCase()

  function pricing() {
    const ineligible = member && access && !paid && !access.trial_available
    return <>
      <h1>{offerTrial ? `Try Akyu free for ${TRIAL_DAYS} days.` : 'Pick your plan.'}</h1>
      <p>{offerTrial
        ? 'Add a card at checkout: you are only charged when the trial ends. Cancel before then and you pay nothing.'
        : 'Both plans include the desktop app, focus timer, day planner and Akyu assistant.'}</p>
      {onPhone && <p className="small soft">Akyu runs on Windows PCs and Macs. You can start here and install it on your computer later.</p>}
      {leaving ? <p className="pricing-note" aria-live="polite">Opening secure checkout…</p>
        : !member && wanted ? <div className="pricing-note">
            <p>You chose {wantedName}. Continue with Google to {offerTrial ? 'start your free trial' : 'check out'}.</p>
            {signInButton()}
          </div>
        : ineligible ? <p className="pricing-note">This Google account has already had a free trial or a plan, so checkout starts the plan today.{wantedName ? ` You chose ${wantedName}: confirm below.` : ''}</p>
        : member && !access ? <p className="pricing-note soft">Checking your account…</p>
        : null}
      <Plans choose={choose} busy={off || (member != null && !access) || member === undefined} trial={offerTrial} selected={wanted} />
      <CurrencySwitch />
      {offerTrial && <TrialSteps />}
      <p className="small soft">{offerTrial
        ? 'After the trial the plan renews automatically until you cancel, any time, in your account. One free trial per person. Any tax is added at checkout.'
        : 'Each plan renews automatically. Manage or cancel in your account. Any tax is added at checkout.'}</p>
    </>
  }

  function download() {
    const windows = <div className="account-status" key="windows">
      <h2 className="pixel">Windows 10 and 11</h2>
      <StoreLink />
    </div>
    const mac = <div className="account-status download-mac" key="mac">
      <h2 className="pixel">Mac (beta)</h2>
      <MacButton placement="download" />
      <MacSteps />
    </div>
    return <>
      <h1>Get Akyu.</h1>
      <p>{onPhone ? 'Open this page on your computer to install Akyu, then sign in inside the app with your Google account.'
        : 'Install Akyu, then sign in inside the app with your Google account.'}</p>
      <p>{member ? <>Sign in to the app as <strong>{member.email || 'this Google account'}</strong> to use your plan.</>
        : `New here? Akyu Pro is free for ${TRIAL_DAYS} days.`}</p>
      {onPhone ? <div className="account-status">
        <h2 className="pixel">Windows and Mac</h2>
        <AppButton key={member?.uid ?? ''} placement="download" email={member?.email} />
      </div> : (onMac ? [mac, windows] : [windows, mac])}
      {!member && <a className="launch-link" href={href('pricing/')}>See plans and the free trial</a>}
    </>
  }

  function account() {
    if (!member) return null
    const failed = returned && paymentFailed && access != null && !paid
    const title = page === 'settings' ? 'Settings.' : failed ? 'Payment didn’t go through.'
      : returned ? (paid ? 'You’re in!' : 'Checking your purchase.') : 'Your Akyu account.'
    return <>
      <h1>{title}</h1>
      <p className="member-email">Signed in as <strong>{member.email || 'a Google user'}</strong></p>
      {page === 'settings' ? <Settings member={member} session={session!} act={act} busy={off} deleted={() => setDeleted(true)} /> : <>
        {page === 'account' && <Inbox member={member} />}
        {failed ? <div className="account-status">
          <p>You have not been charged. Try again, or use another card.</p>
          <a className="btn" href={href('pricing/')}><span className="btn__face">Try again</span></a>
        </div> : <PlanCard access={access} returned={returned} email={member.email} />}
        <div className="account-actions">
          {access?.can_manage && <button disabled={off} onClick={manageBilling} className="text-action">Manage billing</button>}
          <a className="text-action" href={href('account/settings/')}>Settings</a>
          {retry}
        </div>
      </>}
    </>
  }

  return <div className="launch">
    <a className="skip" href="#main">Skip to content</a>
    <header className="launch-header"><div className="launch-nav">
      <a className="launch-brand pixel" href={href('')}><GhostSprite unit={2} /> akyu</a>
      <nav aria-label="Main navigation"><a href={href('')}>Meet Akyu</a><a href={href('pricing/')}>Plans</a>
        {member && <><a href={href('account/')}>Account</a><a href={href('account/settings/')}>Settings</a></>}</nav>
    </div></header>
    {inAppBrowser && !member && (showLogin || page === 'pricing') && <aside className="open-outside" aria-label="Before you sign in">
      <p><strong>Open this page in your normal browser to sign in.</strong> Google may block sign-in inside this app. Use the app’s menu to open it in Chrome or Safari, or copy the link.</p>
      <CopyLink url={location.href} />
    </aside>}
    <main id="main" className={showLogin ? 'login-layout' : 'account-layout'}>
      {showLogin ? <><Desk /><section className="login-copy">
        <h1>{returned ? 'Check your purchase.' : 'Welcome to Akyu.'}</h1>
        <p>Sign in with the Google account you’ll use with your little ghost on your computer.</p>
        {signInButton()}
        <p className="legal-line">By continuing, you agree to the <a href={href('terms/')}>terms</a> and acknowledge the <a href={href('privacy/')}>privacy policy</a>.</p>
        <div className="login-divider" /><a className="launch-link" href={href('')}>Meet your desktop ghost <span aria-hidden="true">↗</span></a>
      </section></> : <section className="account-panel">
        <GhostSprite unit={3} anim={paid ? (returned ? 'celebrateBig' : 'celebrateSmall') : 'idle'} then="idle" />
        {deleted ? <>
          <h1>Your account is deleted.</h1>
          <p>Your Akyu data is erased and any subscription is cancelled. Thank you for trying Akyu.</p>
          <a className="btn" href={href('')}><span className="btn__face">Back to the home page</span></a>
        </> : page === 'pricing' ? pricing() : page === 'download' ? download() : account()}
      </section>}
      <div className="launch-feedback" aria-live="polite">
        {authFailed && <>Google sign-in could not connect. <button className="text-action" onClick={() => { setAuthFailed(false); setAuthAttempt(n => n + 1) }}>Retry Google sign-in</button></>}
        {error && <>{error} {member && page === 'pricing' && !access && retry} <a href={href('contact/')}>Contact support</a></>}
      </div>
      {member && page !== 'login' && !deleted && <button className="text-action sign-out" disabled={off} onClick={() => void act(async () => {
        await session!.signOut()
        window.location.replace(href('login/'))
      })}>Sign out</button>}
      {!member && !showLogin && !deleted && page !== 'download' && <a className="launch-link" href={href('login/')}>Already have Akyu? Sign in</a>}
    </main>
    <footer className="launch-footer"><div><span className="pixel">akyu</span><SiteLinks root={root} /></div></footer>
  </div>
}
