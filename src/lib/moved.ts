import { siteHref } from './audience'

/** Chapters that were on the home page until 30 December 2026 and are now on the Features page. */
const MOVED = new Set([
  'meet', 'talk', 'talk-demo', 'slips', 'plan-demo', 'time', 'nudge', 'write', 'write-demo', 'recap', 'toolkit', 'how',
])

/** Sends an old link like /#talk to the same chapter on the Features page. True if it is on its way. */
export function goToMovedSection(): boolean {
  const id = window.location.hash.slice(1)
  if (!MOVED.has(id)) return false
  window.location.replace(siteHref(`features/#${id}`))
  return true
}
