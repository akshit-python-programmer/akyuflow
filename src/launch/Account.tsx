/** The plan card on the account page and after checkout: what the plan is, what happens next,
 * and when money moves. Every sentence comes from the function's answer (billing.ts). */
import { PcLinkForm } from '../components/PcLinkForm'
import { siteHref } from '../lib/audience'
import { onMac, onPhone } from '../lib/device'
import type { Entitlement } from './billing'
import { storeUrl } from './config'
import { MacButton } from './MacApp'
import { days, daysLeft, longDate, planName, planPrice } from './words'

interface Status {
  title: string
  lines: string[]
  next?: 'trial' | 'plans' | 'app'
}

/** The plan in plain words. `returned` is the page Dodo sends people back to after checkout. */
export function planStatus(access: Entitlement, returned: boolean): Status {
  const price = planPrice(access)
  if (access.plan === 'founding') {
    return { title: 'Founding member', lines: ['Thank you for being here early. Akyu Pro is yours.'], next: 'app' }
  }
  if (access.plan === 'pro' && access.in_trial) {
    if (access.ends_at) {
      return {
        title: `Free trial · ends ${longDate(access.ends_at)}`,
        lines: ['You cancelled, so nothing will be charged.', `Akyu Pro keeps working until ${longDate(access.ends_at)}.`],
        next: 'app',
      }
    }
    const left = daysLeft(access.trial_ends_at)
    return {
      title: returned ? 'Your free trial has started' : `Free trial · ${days(left)} left`,
      lines: [
        `Your trial ends on ${longDate(access.trial_ends_at)}. Then ${planName(access)} starts${price ? ` at ${price}` : ''}, charged to the card you added.`,
        'Cancel before then in Manage billing and you pay nothing.',
      ],
      next: 'app',
    }
  }
  if (access.plan === 'pro' && (access.status === 'past_due' || access.status === 'on_hold')) {
    return {
      title: 'Payment needed',
      lines: ['Your last payment did not go through. Update your card in Manage billing to keep Akyu Pro.'],
      next: 'app',
    }
  }
  if (access.plan === 'pro' && access.ends_at) {
    return {
      title: `Akyu Pro until ${longDate(access.ends_at)}`,
      lines: ['Your plan is cancelled and will not renew. You keep everything until then.'],
      next: 'app',
    }
  }
  if (access.plan === 'pro') {
    return {
      title: returned ? 'Akyu Pro is active' : 'Your plan is active',
      lines: [
        `${planName(access)}${price ? ` · ${price}` : ''}.`,
        ...(access.renews_at ? [`Next renewal ${longDate(access.renews_at)}.`] : []),
      ],
      next: 'app',
    }
  }
  if (returned) {
    return {
      title: 'Waiting for confirmation',
      lines: ['Payment confirmation can take a moment. You can check again here or come back to your account later.'],
    }
  }
  if (access.trial_available) {
    return {
      title: 'No plan yet',
      lines: [`Try Akyu Pro free for ${days(access.trial_days)}. Add a card at checkout: you are only charged when the trial ends, and you can cancel before then.`],
      next: 'trial',
    }
  }
  const ended = access.status !== 'none'
  return {
    title: ended ? 'Your plan has ended' : 'No active plan',
    lines: [ended ? 'Choose a plan to keep using Akyu on your desktop.' : 'Choose a plan to use Akyu on your desktop.'],
    next: 'plans',
  }
}

/** The way to the app: the Microsoft Store on a PC, the download on a Mac, a link by email on a phone. */
export function AppButton({ placement, email }: { placement: string; email?: string | null }) {
  if (onPhone) return <PcLinkForm placement={placement} email={email ?? undefined} />
  if (onMac) return <MacButton placement={placement} />
  return <StoreLink />
}

export function StoreLink() {
  return <a className="btn" href={storeUrl} target="_blank" rel="noopener">
    <span className="btn__face">Get it from Microsoft Store <span aria-hidden="true">&nbsp;↗</span></span>
  </a>
}

export function PlanCard({ access, returned, email }: { access?: Entitlement; returned: boolean; email?: string | null }) {
  if (!access) {
    return <div className="account-status" aria-live="polite">
      <h2 className="pixel">Checking your plan…</h2><p>Connecting to Akyu billing.</p>
    </div>
  }
  const status = planStatus(access, returned)
  return <div className="account-status" aria-live="polite" data-trial={access.in_trial ? '' : undefined}>
    <h2 className="pixel">{status.title}</h2>
    {status.lines.map(line => <p key={line}>{line}</p>)}
    {status.next === 'app' && <>
      <p>Open Akyu on your computer and sign in with this same Google account.</p>
      <AppButton placement={returned ? 'checkout_return' : 'account'} email={email} />
      {onMac && <p className="small soft"><a href={siteHref('download/')}>How to open it the first time</a></p>}
    </>}
    {status.next === 'trial' && <a className="btn" href={siteHref('pricing/')}><span className="btn__face">Start your free trial</span></a>}
    {status.next === 'plans' && <a className="btn" href={siteHref('pricing/')}><span className="btn__face">See plans</span></a>}
  </div>
}
