/** The Mac beta's download button, and how to open it the first time. */
import { track } from '../lib/track'
import { site } from '../site.config'
import { MAC_NEEDS, macUrl } from './config'

export function MacButton({ placement }: { placement: string }) {
  return <a className="btn" href={macUrl} onClick={() => track('cta_click', { cta: 'mac_download', placement })}>
    <span className="btn__face">Download for Mac (beta)</span>
  </a>
}

/** Akyu is not signed with an Apple Developer ID yet, so macOS stops it once. These are Apple's
 * own steps for that (macOS 15 and newer). Take them, and the founder's note, out when a signed version ships. */
export function MacSteps() {
  return <>
    <p>Needs {MAC_NEEDS}.</p>
    <aside className="mac-note" aria-label="A note from the founder">
      <p>I’m a student and can’t afford Apple’s $99 developer plan yet. I’ll buy it as soon as Akyu makes some revenue. Thank you for supporting me <span role="img" aria-label="heart">❤️</span></p>
      <p className="mac-note__by">{site.founder.name}, founder</p>
    </aside>
    <p><strong>macOS will stop Akyu the first time.</strong> Apple hasn’t checked this beta yet. Only go on if you’re happy to trust it:</p>
    <ol>
      <li>Open the downloaded file and drag Akyu onto Applications.</li>
      <li>Open Akyu from Applications. macOS says it can’t check it. Press Done.</li>
      <li>Open System Settings, then Privacy &amp; Security. Scroll down to Akyu and press Open Anyway.</li>
    </ol>
    <p>You only do this once for each version.</p>
  </>
}
