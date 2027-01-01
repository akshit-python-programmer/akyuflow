import { REFUND_DAYS } from '../launch/config'
import { site } from '../site.config'

/** The refund promise, beside the plans. The terms (TermsPage.tsx) and the trial answer in the
 * questions (Faq.tsx, index.html) say the same: change them together. */
export function RefundPromise() {
  return <p className="refund">
    Charged and didn’t want it? <a href={`mailto:${site.supportEmail}?subject=Akyu%20refund`}>Email me</a> within {REFUND_DAYS} days
    of your first payment for a full refund.
  </p>
}
