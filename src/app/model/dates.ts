/**
 * Days and times as the web app keeps them.
 *
 * A day is a local date key, "2026-12-17". A time of day is minutes after
 * midnight (545 is 9:05 am). Moments (when a session started) are epoch
 * milliseconds. Keeping the three apart keeps time zones out of the planner.
 */

export type DayKey = string

const pad = (n: number) => String(n).padStart(2, '0')

export function dayKey(date: Date = new Date()): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function fromKey(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function today(): DayKey {
  return dayKey()
}

export function addDays(key: DayKey, n: number): DayKey {
  const date = fromKey(key)
  date.setDate(date.getDate() + n)
  return dayKey(date)
}

/** 0 is Sunday, as Date counts. */
export function weekday(key: DayKey): number {
  return fromKey(key).getDay()
}

/** The Monday on or before this day. */
export function mondayOf(key: DayKey): DayKey {
  const back = (weekday(key) + 6) % 7
  return addDays(key, -back)
}

export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000)
}

export function nowMinutes(): number {
  const d = new Date()
  return d.getHours() * 60 + d.getMinutes()
}

/** Minutes after midnight for an epoch moment, on its own day. */
export function minutesOf(ms: number): number {
  const d = new Date(ms)
  return d.getHours() * 60 + d.getMinutes()
}

/** The epoch moment of a time on a day. */
export function momentOf(key: DayKey, minutes: number): number {
  const d = fromKey(key)
  d.setMinutes(minutes)
  return d.getTime()
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

/** "Today", "Tomorrow", "Yesterday", "Mon 21 Dec". */
export function dayLabel(key: DayKey, ref: DayKey = today()): string {
  const diff = daysBetween(ref, key)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  const d = fromKey(key)
  if (diff > 1 && diff < 7) return DAY_NAMES[d.getDay()]
  return `${DAY_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** "Thursday, 17 December". */
export function longDay(key: DayKey): string {
  const d = fromKey(key)
  return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`
}

/** "17 Dec". */
export function shortDate(key: DayKey): string {
  const d = fromKey(key)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** 1080 -> "6 pm", 1110 -> "6:30 pm". */
export function timeLabel(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  const h = Math.floor(m / 60)
  const rest = m % 60
  const h12 = h % 12 === 0 ? 12 : h % 12
  return `${h12}${rest ? `:${pad(rest)}` : ''} ${h < 12 ? 'am' : 'pm'}`
}

/** 1110 -> "6:30", for a timeline's labels. */
export function clockLabel(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  const h = Math.floor(m / 60)
  return `${h % 12 === 0 ? 12 : h % 12}:${pad(m % 60)}`
}

/** 90 -> "1 h 30 min", 25 -> "25 min". */
export function durationLabel(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/** 90 -> "1h 30", for tight places. */
export function durationShort(minutes: number): string {
  const total = Math.max(0, Math.round(minutes))
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${pad(m)}`
}

/** 95 -> "1:35", 3725 -> "1:02:05". */
export function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const rest = s % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(rest)}` : `${m}:${pad(rest)}`
}

/** 95 -> "1 minute 35 seconds", rounded to whole minutes past two minutes. */
export function spellSeconds(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  if (s < 60) return `${s} ${s === 1 ? 'second' : 'seconds'}`
  const m = Math.round(s / 60)
  if (m < 60) return `${m} ${m === 1 ? 'minute' : 'minutes'}`
  const h = Math.floor(m / 60)
  const rest = m % 60
  return `${h} ${h === 1 ? 'hour' : 'hours'}${rest ? ` ${rest} min` : ''}`
}

/** For <input type="time">: 1110 -> "18:30". */
export function toInputTime(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

export function fromInputTime(value: string): number | undefined {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value)
  if (!match) return undefined
  return Number(match[1]) * 60 + Number(match[2])
}

export function roundTo(minutes: number, step = 5): number {
  return Math.round(minutes / step) * step
}

export function ceilTo(minutes: number, step = 5): number {
  return Math.ceil(minutes / step) * step
}

export const MONTH_INDEX: Record<string, number> = Object.fromEntries(
  MONTHS_LONG.flatMap((name, i) => [
    [name.toLowerCase(), i],
    [name.slice(0, 3).toLowerCase(), i],
  ]),
)
