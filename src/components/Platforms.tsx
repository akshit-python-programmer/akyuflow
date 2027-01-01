import type { ReactNode } from 'react'
import { siteHref } from '../lib/audience'
import { onMac, onPhone } from '../lib/device'
import { track } from '../lib/track'
import { storeUrl } from '../launch/config'
import './Platforms.css'

/** Both drawings are from Simple Icons 9.21.0 (CC0). The logos belong to Microsoft and Apple. */
const WINDOWS = 'M0,0H11.377V11.372H0ZM12.623,0H24V11.372H12.623ZM0,12.623H11.377V24H0Zm12.623,0H24V24H12.623'
const APPLE =
  'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701'

function Face({ icon, name, note }: { icon: string; name: string; note: string }) {
  return (
    <>
      <svg className="platforms__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d={icon} />
      </svg>
      <span>
        <strong>{name}</strong>
        <span className="platforms__note">{note}</span>
      </span>
    </>
  )
}

/** Available on Windows and Mac. On a computer each one leads to its download, the visitor's own
 * first; on a phone nothing can be installed, so they are only labels. */
export function Platforms() {
  const windows: ReactNode = onPhone ? (
    <span className="platforms__item">
      <Face icon={WINDOWS} name="Windows" note="10 and 11" />
    </span>
  ) : (
    <a
      className="platforms__item"
      href={storeUrl}
      target="_blank"
      rel="noopener"
      onClick={() => track('cta_click', { cta: 'store', placement: 'hero_windows' })}
    >
      <Face icon={WINDOWS} name="Windows" note="Microsoft Store" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
  const mac: ReactNode = onPhone ? (
    <span className="platforms__item">
      <Face icon={APPLE} name="Mac" note="Beta, M1 or newer" />
    </span>
  ) : (
    <a
      className="platforms__item"
      href={siteHref('download/')}
      onClick={() => track('cta_click', { cta: 'download_page', placement: 'hero_mac' })}
    >
      <Face icon={APPLE} name="Mac" note="Beta, M1 or newer" />
    </a>
  )
  return (
    <div className="platforms">
      <p className="small soft" id="platforms-label">
        Available on
      </p>
      <ul aria-labelledby="platforms-label">
        {onMac ? (
          <>
            <li>{mac}</li>
            <li>{windows}</li>
          </>
        ) : (
          <>
            <li>{windows}</li>
            <li>{mac}</li>
          </>
        )}
      </ul>
    </div>
  )
}
