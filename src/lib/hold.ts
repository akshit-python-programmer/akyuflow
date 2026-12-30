import { useEffect } from 'react'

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

/**
 * A link like /#plans arrives before the page is drawn, so the browser cannot find the
 * section itself. This goes there once React has drawn it.
 */
export function useHashJump() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    const destination = id ? document.getElementById(id) : null
    if (!destination) return
    preparePageNavigation(destination)
    const jump = () => destination.scrollIntoView({ block: 'start', behavior: 'instant' })
    jump()
    // Fonts and pictures arriving can push the section down a little: settle once more.
    const timer = window.setTimeout(jump, 400)
    return () => window.clearTimeout(timer)
  }, [])
}
