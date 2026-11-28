/**
 * In-page navigation. When someone follows a link to a part of the page, the
 * demos they scroll past on the way should not start playing for them: they
 * check `pageNavigationPending()` first. Nothing on the page ever holds the
 * scroll still.
 */

let navigationTarget: Element | null = null
let navigationTimer = 0

/** Notes where an in-page link is heading, so demos on the way can stay quiet. */
export function preparePageNavigation(target: Element) {
  navigationTarget = target
  window.clearTimeout(navigationTimer)
  navigationTimer = window.setTimeout(() => {
    navigationTarget = null
  }, 10_000)
}

/** True until the requested destination is reached or the navigation times out. */
export function pageNavigationPending(): boolean {
  if (!navigationTarget) return false
  const box = navigationTarget.getBoundingClientRect()
  const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0
  if (box.top <= window.innerHeight * 0.75 && box.bottom > header) {
    window.clearTimeout(navigationTimer)
    navigationTarget = null
    return false
  }
  return true
}
