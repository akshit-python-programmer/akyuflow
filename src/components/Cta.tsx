import { audienceHref } from '../lib/audience'
import { track } from '../lib/track'

export function PlanLink({ placement, small = false }: { placement: string; small?: boolean }) {
  return <a className={`btn ${small ? 'btn--small' : ''}`} href="#plans"
    onClick={() => track('cta_click', { cta: 'plans', placement })}>
    <span className="btn__face">See plans</span>
  </a>
}

export function LoginLink() {
  return <a className="link" href={audienceHref('../login/')}>Sign in</a>
}
