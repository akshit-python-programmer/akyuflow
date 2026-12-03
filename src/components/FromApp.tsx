import { TRIAL_DAYS } from '../launch/config'
import './FromApp.css'

/** A word for people the Windows app sent here after they signed in without a plan
 * (the app opens /?from=app). The page below does the explaining; this only says what to do. */
export function FromApp() {
  if (new URLSearchParams(window.location.search).get('from') !== 'app') return null
  return (
    <aside className="fromapp" aria-label="From the Akyu app">
      <div className="wrap fromapp__in">
        <p>
          <strong>You’re signed in to the Akyu app.</strong> To unlock Akyu Pro, pick a plan and sign in here with the
          same Google account. New accounts get {TRIAL_DAYS} days free.
        </p>
        <a className="btn btn--small" href="#plans">
          <span className="btn__face">See plans</span>
        </a>
      </div>
    </aside>
  )
}
