/** Counts a step towards a trial once per browser tab. No page around it, so it can be tested. */
export type Step = 'pricing_opened' | 'google_pressed' | 'signed_in' | 'checkout_opened'

/** `store` is the tab's own storage, or null when the browser blocks it. Nothing here may ever get
 * in the way of signing in or paying, so every failure is swallowed. */
export function stepCounter(
  send: (body: string) => void,
  store: Pick<Storage, 'getItem' | 'setItem'> | null,
  device: 'phone' | 'computer',
): (step: Step) => void {
  const seen = new Set<Step>()
  return step => {
    if (seen.has(step)) return
    seen.add(step)
    const key = `akyu.step.${step}`
    try {
      if (store?.getItem(key)) return
      store?.setItem(key, '1')
    } catch { /* storage is blocked: once per page instead */ }
    try { send(JSON.stringify({ step, device })) } catch { /* an ad blocker: the count is lost */ }
  }
}
