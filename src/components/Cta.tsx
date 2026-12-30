import { homeHref, siteHref } from '../lib/audience'
import { track } from '../lib/track'

/** On a phone, the way back to the "email me the link" form at the top of the home page. */
export function PcLinkJump({ placement, className = 'btn btn--small' }: { placement: string; className?: string }) {
  return <a className={className} href={homeHref('#pc-link')}
    onClick={() => track('cta_click', { cta: 'pc_link', placement })}>
    <span className="btn__face">Get the link</span>
  </a>
}

/** The site's one main button. It goes straight to the pricing page, where picking a plan signs you in. */
export function TrialLink({ placement, label = 'Start your free trial', className = 'btn', onPointerEnter }: {
  placement: string
  label?: string
  className?: string
  onPointerEnter?: () => void
}) {
  return <a className={className} href={siteHref('pricing/')} onPointerEnter={onPointerEnter}
    onClick={() => track('cta_click', { cta: 'trial', placement })}>
    <span className="btn__face">{label}</span>
  </a>
}

export function LoginLink() {
  return <a className="link" href={siteHref('login/')}>Sign in</a>
}
