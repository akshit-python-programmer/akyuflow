import { site } from '../site.config'
import { audience } from './audience'

/** Events from the public demos and marketing pages. Account and payment details stay out. */
type Props = Record<string, string | number | boolean>
type Sender = (event: string, props?: Props) => void

interface PlausibleFn {
  (event: string, options?: { props?: Props }): void
  q?: unknown[]
  o?: unknown
  init?: (options?: unknown) => void
}

declare global {
  interface Window {
    plausible?: PlausibleFn
    umami?: { track: (event: string, data?: Props) => void }
  }
}

/** This computer and the home network: `npm run dev`, `npm run preview`, a phone on the same Wi-Fi. */
const LOCAL =
  /^(localhost|.+\.localhost|.+\.local|\[::1\]|127(\.\d+){3}|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2})$/i

/** Trying the site out must not look like a visitor in the numbers. */
const counted = !import.meta.env.DEV && !LOCAL.test(window.location.hostname)

let sender: Sender | null = null
let started = false
const waiting: Array<[string, Props | undefined]> = []

function ready(next: Sender) {
  sender = next
  for (const [event, props] of waiting.splice(0)) next(event, props)
}

function loadScript(src: string, attributes: Record<string, string>, onLoad?: () => void) {
  const script = document.createElement('script')
  script.defer = true
  script.src = src
  for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value)
  if (onLoad) script.addEventListener('load', onLoad)
  document.head.appendChild(script)
}

export function initAnalytics() {
  if (started || !counted) return
  started = true
  const config = site.analytics

  if (config.provider === 'umami') {
    loadScript(config.scriptSrc, { 'data-website-id': config.websiteId }, () =>
      ready((event, props) => window.umami?.track(event, props)),
    )
  }

  if (config.provider === 'plausible') {
    // Plausible's own queue stub: calls made before the script arrives are replayed by it.
    const stub: PlausibleFn = function (...args: unknown[]) {
      ;(stub.q = stub.q || []).push(args)
    } as PlausibleFn
    stub.init = (options?: unknown) => {
      stub.o = options || {}
    }
    window.plausible = window.plausible || stub
    loadScript(config.scriptSrc, config.domain ? { 'data-domain': config.domain } : {})
    if (!config.domain) window.plausible.init?.()
    ready((event, props) => window.plausible?.(event, props ? { props } : undefined))
  }
}

export function track(event: string, base?: Props) {
  // Every event says which voice the page was read in.
  const props: Props = { ...base, audience: audience() }
  // Lets any other tool on the page (a tag manager, a test) listen in.
  window.dispatchEvent(new CustomEvent('akyu:track', { detail: { event, props } }))
  if (import.meta.env.DEV) console.info('[akyu:track]', event, props)
  if (site.analytics.provider === 'none' || !counted) return
  if (sender) sender(event, props)
  else waiting.push([event, props])
}
