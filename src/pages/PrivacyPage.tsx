import { site } from '../site.config'
import { audienceHref } from '../lib/audience'

export function PrivacyPage() {
  return <article className="doc"><p className="doc__kicker pixel">Privacy</p><h1>Your data in Akyu.</h1>
    <p className="doc__updated small soft">Updated {site.legal.updated}</p>
    <section><h2>Google sign-in and billing</h2><p>Google and Firebase authenticate you. Your browser stores a sign-in session so you can return to your account. Akyu uses your Firebase account ID and email to connect a Dodo Payments subscription to the same account on Windows.</p><p>Dodo collects payment and billing details in its checkout. Akyu stores subscription status, billing dates and provider references in Firebase to check access and open your billing portal.</p></section>
    <section><h2>Your Windows workspace</h2><p>Tasks, calendar blocks and focus sessions are saved on your computer. Account sync sends workspace records to Firestore. Local activity tracking can record app names and window titles. You can review tracking and drift settings in the app.</p></section>
    <section><h2>Assistant and voice</h2><p>When you ask for a plan, rewrite or help with a window, relevant text and task context are sent to the cloud assistant. With AI drift checks enabled, recent app names, window titles and task context may also be sent to assess a distraction. Cloud voice features send audio for transcription or response text for speech when used.</p></section>
    <section><h2>Site visits and messages</h2><p>The public site uses Umami for visits and interactions. Attempts to pay and messages to support are separate from the site demos. The demos run in your browser. The waitlist and contact forms send the information you enter through Web3Forms so {site.founder.name} can respond or send the launch email.</p></section>
    <section><h2>Your choices</h2><p>You can sign out of this browser, manage your subscription from your account, and change optional desktop features in Settings. For questions about your data, account deletion or removal from the waitlist, <a href={audienceHref('../contact/')}>contact Akyu</a> or email <a href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>.</p></section>
  </article>
}
