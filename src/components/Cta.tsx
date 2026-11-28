import { siteHref } from '../lib/audience'
import { track } from '../lib/track'

/** The page's main button: it goes to the plans. */
export function PlanLink({ placement, small = false, label = 'Get Akyu Pro' }: { placement: string; small?: boolean; label?: string }) {
  return <a className={`btn ${small ? 'btn--small' : ''}`} href="#plans"
    onClick={() => track('cta_click', { cta: 'plans', placement })}>
    <span className="btn__face">{label}</span>
  </a>
}

export function LoginLink() {
  return <a className="link" href={siteHref('login/')}>Sign in</a>
}
