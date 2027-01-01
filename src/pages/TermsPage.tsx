import { site } from '../site.config'
import { plans, REFUND_DAYS, sale, TRIAL_DAYS } from '../launch/config'
import { audienceHref } from '../lib/audience'
import { price } from '../lib/currency'

const [monthly, yearly] = plans

export function TermsPage() {
  return <article className="doc">
    <p className="doc__kicker pixel">Terms</p><h1>Using Akyu.</h1>
    <p className="doc__updated small soft">Updated {site.legal.updated}</p>
    <section><h2>Your subscription</h2>
      <p>Akyu is a productivity app for Windows and Mac made by {site.founder.name}. Akyu Pro costs {price(monthly.amount.USD, 'USD')} each month or {price(sale.after, 'USD')} each year, in US dollars. A yearly subscription started by {sale.lastDay}, 2027 costs {price(sale.usd, 'USD')} each year instead, and keeps that price when it renews for as long as it stays active. With a billing address in India it costs {price(monthly.amount.INR, 'INR')} each month or {price(yearly.amount.INR, 'INR')} each year, in Indian rupees. Both subscriptions include the same features. Dodo Payments shows the final amount, applicable taxes and renewal terms before you pay.</p>
      <p>New accounts can try Akyu Pro free for {TRIAL_DAYS} days. You add a payment method at checkout, and the first payment is taken when the trial ends. Cancel before then and you are not charged. There is one free trial per person: an account or email that has had a trial or a plan before starts paying at checkout.</p>
      <p>Your plan renews each billing period until you cancel. To review your subscription, update your payment method or cancel, open <a href={audienceHref('../account/')}>your account</a> and select Manage billing. Your account shows your access end date once cancellation takes effect.</p>
    </section>
    <section><h2>Getting the app</h2><p>Sign in with Google when you start your trial or subscribe. Once checkout is confirmed, install Akyu from the Microsoft Store, or download the Mac beta from this site, and sign in with the same account. The website demos are scripted examples you can try before subscribing.</p></section>
    <section><h2>Billing questions and refunds</h2><p>If you ask within {REFUND_DAYS} days of your first payment for Akyu Pro, you get all of it back, whatever the reason. This applies once per person. The subscription is cancelled at the same time. To ask, email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>.</p><p>For a charge you don’t recognise, a duplicate payment or a refund request, contact Akyu with your receipt reference and checkout email. The terms presented at checkout and your applicable consumer rights govern the request.</p></section>
    <section><h2>Closing your account</h2><p>You can delete your account in <a href={audienceHref('../account/settings/')}>Settings</a>. Deleting it cancels any subscription first, so nothing more is charged, then erases the account and what Akyu keeps for it online. Payments already made are handled as described above.</p></section>
    <section><h2>Using the assistant</h2><p>Akyu helps you organise tasks and time. Review suggested plans and drafts before using them. Akyu is a productivity tool and does not provide medical care.</p></section>
    <section><h2>Questions</h2><p><a href={audienceHref('../contact/')}>Contact {site.founder.name}</a> for help with these terms, your purchase or your account.</p></section>
  </article>
}
