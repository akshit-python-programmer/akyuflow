import { siteHref } from '../lib/audience'
import { track } from '../lib/track'

/** On a phone, the way back to the "email me the link" form at the top of the page. */
export function PcLinkJump({ placement, className = 'btn btn--small' }: { placement: string; className?: string }) {
  return <a className={className} href="#pc-link"
    onClick={() => track('cta_click', { cta: 'pc_link', placement })}>
    <span className="btn__face">Get the link</span>
  </a>
}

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
