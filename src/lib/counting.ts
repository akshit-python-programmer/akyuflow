/** Is this browser counted at all? One answer for Umami and for the trial steps. */

/** This computer and the home network: `npm run dev`, `npm run preview`, a phone on the same Wi-Fi. */
const LOCAL =
  /^(localhost|.+\.localhost|.+\.local|\[::1\]|127(\.\d+){3}|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2})$/i
const KEY = 'akyu.count'
const UMAMI = 'umami.disabled' // Umami's own switch, read by its script

/** Opening any page with ?count=off keeps this browser out of the numbers until ?count=on. */
export function readCountSwitch() {
  const wanted = new URLSearchParams(window.location.search).get('count')
  try {
    if (wanted === 'off') {
      localStorage.setItem(KEY, 'off')
      localStorage.setItem(UMAMI, '1')
    } else if (wanted === 'on') {
      localStorage.removeItem(KEY)
      localStorage.removeItem(UMAMI)
    }
  } catch {
    /* storage is blocked: nothing can be remembered */
  }
}

/** Trying the site out must not look like a visitor in the numbers. */
export function counted(): boolean {
  if (import.meta.env.DEV || LOCAL.test(window.location.hostname)) return false
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}
