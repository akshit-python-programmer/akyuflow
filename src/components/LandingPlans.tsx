import { audienceHref } from '../lib/audience'
import { Plans } from '../launch/Plans'
import { downloadUrl } from '../launch/config'
import { WaitlistForm } from './WaitlistForm'

export function LandingPlans() {
  return <section id="plans" className="wrap section" data-recap="Plans">
    <h2>Akyu Pro for Windows</h2>
    <p>Both plans include your desktop ghost, day planner, focus timer and assistant.</p>
    <Plans available={() => true} choose={plan => window.location.assign(audienceHref('../login/?plan=' + plan))} />
    <p className="small soft">Prices in USD. Plans renew automatically. You can cancel from your account.</p>
    {!downloadUrl && <div className="launch-waitlist"><h3>Get the Windows launch email</h3><WaitlistForm placement="landing" /></div>}
  </section>
}
