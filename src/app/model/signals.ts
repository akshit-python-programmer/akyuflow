/**
 * The quiet ways Akyu gets your attention when its tab is behind other
 * windows: a soft two-note chime, and a system notification if you allowed
 * them. Quiet hours turn both off.
 */

import type { Settings } from './types'

/** True during the quiet hours in Settings. */
export function isQuiet(settings: Settings, minutes = new Date().getHours() * 60 + new Date().getMinutes()): boolean {
  const { quietFrom: from, quietTo: to } = settings
  if (from === to) return false
  return from < to ? minutes >= from && minutes < to : minutes >= from || minutes < to
}

let audio: AudioContext | null = null

/** A soft chime: two sine notes, the second a fifth above. */
export function chime(settings: Settings, kind: 'soft' | 'happy' = 'soft') {
  if (!settings.sounds || isQuiet(settings)) return
  try {
    audio ??= new AudioContext()
    const ctx = audio
    if (ctx.state === 'suspended') void ctx.resume()
    const notes = kind === 'happy' ? [523.25, 659.25, 783.99] : [587.33, 880]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      const at = ctx.currentTime + i * 0.16
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0, at)
      gain.gain.linearRampToValueAtTime(0.12, at + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.9)
      osc.connect(gain).connect(ctx.destination)
      osc.start(at)
      osc.stop(at + 1)
    })
  } catch {
    /* no audio: the bubble still shows */
  }
}

export function notificationsSupported(): boolean {
  return typeof Notification !== 'undefined'
}

export async function askNotificationPermission(): Promise<boolean> {
  if (!notificationsSupported()) return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  return (await Notification.requestPermission()) === 'granted'
}

/** A system notification, only while Akyu's tab is hidden. Clicking it brings the tab back. */
export function notify(settings: Settings, title: string, body: string) {
  if (!settings.notifications || isQuiet(settings) || !document.hidden) return
  if (!notificationsSupported() || Notification.permission !== 'granted') return
  try {
    const note = new Notification(title, { body, icon: new URL('../favicon.svg', location.href).href, tag: 'akyu', silent: true })
    note.onclick = () => {
      window.focus()
      note.close()
    }
  } catch {
    /* some browsers only notify from a service worker */
  }
}
