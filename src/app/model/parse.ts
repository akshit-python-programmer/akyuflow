/**
 * Quick add that gets you: "call mum tmr 6pm #family" becomes a task called
 * "Call mum", tomorrow at 6 pm, tagged #family, with a phone for an icon.
 *
 * Plain rules, run on this device:
 *   - days: today, tonight, tomorrow (tmr, tmrw), day after tomorrow, a weekday
 *     ("thu", "next monday"), "in 3 days", "next week", "20 dec", "dec 20";
 *   - times: "at 6", "6pm", "6:30", "18:00", "noon", "from 2 to 3:30";
 *     1 to 7 without am or pm means afternoon;
 *   - "by 4" is a deadline; "for 30m", "for 1.5h" is a length;
 *   - "#tag"; "every day", "every weekday", "every mon and thu" repeat.
 */

import { addDays, dayKey, fromKey, mondayOf, MONTH_INDEX, today, weekday, type DayKey } from './dates'
import type { Repeat } from './types'

export interface ParsedTask {
  title: string
  emoji: string
  tag?: string
  /** A day was named. */
  day?: DayKey
  start?: number
  minutes?: number
  /** Deadline, in minutes after midnight. */
  by?: number
  repeat?: Repeat
  fixed: boolean
}

const WEEKDAY_WORDS: ReadonlyArray<readonly [RegExp, number]> = [
  [/^sun(day)?$/, 0],
  [/^mon(day)?$/, 1],
  [/^tue(s(day)?)?$/, 2],
  [/^wed(s|nesday)?$/, 3],
  [/^thu(r(s(day)?)?)?$/, 4],
  [/^fri(day)?$/, 5],
  [/^sat(urday)?$/, 6],
]

const WEEKDAY_PATTERN =
  'sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues|tue|weds|wed|thurs|thur|thu|fri|sat'

export function weekdayIndex(word: string): number | undefined {
  const w = word.toLowerCase()
  for (const [pattern, index] of WEEKDAY_WORDS) if (pattern.test(w)) return index
  return undefined
}

/** The next time this weekday comes round: today counts, unless `next` asks for the week after. */
export function nextWeekday(index: number, base: DayKey, next = false): DayKey {
  let ahead = (index - weekday(base) + 7) % 7
  if (next) {
    if (ahead === 0) ahead = 7
    // "next Friday" said on a Monday means the Friday of next week.
    else if (addDays(base, ahead) < addDays(mondayOf(base), 7)) ahead += 7
  }
  return addDays(base, ahead)
}

/** Reads an hour and minute, with am or pm if given. 1 to 7 alone are afternoon hours. */
export function toMinutes(hour: number, minute = 0, meridiem?: string): number | null {
  if (minute > 59) return null
  const m = meridiem?.toLowerCase().replace(/\./g, '')
  if (m) {
    if (hour < 1 || hour > 12) return null
    let h = hour % 12
    if (m === 'pm') h += 12
    return h * 60 + minute
  }
  if (hour > 23) return null
  if (hour >= 13 || hour === 0) return hour * 60 + minute
  if (hour <= 7) return (hour + 12) * 60 + minute
  return hour * 60 + minute
}

const MERIDIEM = '(am|pm|a\\.m\\.|p\\.m\\.)'

/** Finds a pattern, hands back its match and the text without it. */
function take(text: string, pattern: RegExp): { match: RegExpExecArray; rest: string } | null {
  const match = pattern.exec(text)
  if (!match) return null
  return { match, rest: `${text.slice(0, match.index)} ${text.slice(match.index + match[0].length)}` }
}

/** Reads a day out of text, if one is named. */
export function takeDay(text: string, base: DayKey = today()): { day?: DayKey; evening?: boolean; rest: string } {
  let hit = take(text, /\b(?:on\s+)?(?:the\s+)?day\s+after\s+tomorrow\b/i)
  if (hit) return { day: addDays(base, 2), rest: hit.rest }

  hit = take(text, /\btonight\b/i)
  if (hit) return { day: base, evening: true, rest: hit.rest }

  hit = take(text, /\b(?:for\s+)?today\b/i)
  if (hit) return { day: base, rest: hit.rest }

  hit = take(text, /\b(?:for\s+)?(?:tomorrow|tmrw|tmrow|tmr|tmw|tomoz|tomo|2moro)\b/i)
  if (hit) return { day: addDays(base, 1), rest: hit.rest }

  hit = take(text, /\bin\s+(\d{1,2}|a|one|two|three|four|five|six|seven)\s+(day|days|week|weeks)\b/i)
  if (hit) {
    const words: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 }
    const n = Number(hit.match[1]) || words[hit.match[1].toLowerCase()] || 1
    return { day: addDays(base, /week/i.test(hit.match[2]) ? n * 7 : n), rest: hit.rest }
  }

  hit = take(text, /\bnext\s+week\b/i)
  if (hit) return { day: addDays(mondayOf(base), 7), rest: hit.rest }

  hit = take(text, /\bthis\s+weekend\b|\b(?:at\s+the\s+|on\s+the\s+)?weekend\b/i)
  if (hit) return { day: nextWeekday(6, base), rest: hit.rest }

  // "on thu", "next monday", "this friday". Short forms that are also words (sat, sun, wed)
  // count only after on, this, next or by, or at the very end.
  hit = take(text, new RegExp(`\\b(on|this|next|by|until|till)?\\s*\\b(${WEEKDAY_PATTERN})\\b`, 'i'))
  if (hit) {
    const word = hit.match[2].toLowerCase()
    const lead = hit.match[1]?.toLowerCase()
    const ambiguous = /^(sat|sun|wed)$/.test(word)
    const atEnd = hit.match.index + hit.match[0].length >= text.trimEnd().length
    const index = weekdayIndex(word)
    if (index !== undefined && (!ambiguous || lead || atEnd)) {
      return { day: nextWeekday(index, base, lead === 'next'), rest: hit.rest }
    }
  }

  // "20 dec", "20th of december", "dec 20".
  const months = Object.keys(MONTH_INDEX).join('|')
  let date: number | undefined
  let month: number | undefined
  hit = take(text, new RegExp(`\\b(?:on\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${months})\\b`, 'i'))
  if (hit) {
    date = Number(hit.match[1])
    month = MONTH_INDEX[hit.match[2].toLowerCase()]
  } else {
    hit = take(text, new RegExp(`\\b(?:on\\s+)?(${months})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b`, 'i'))
    if (hit) {
      date = Number(hit.match[2])
      month = MONTH_INDEX[hit.match[1].toLowerCase()]
    }
  }
  if (hit && date !== undefined && month !== undefined && date >= 1 && date <= 31) {
    const baseDate = fromKey(base)
    let candidate = new Date(baseDate.getFullYear(), month, date)
    if (candidate < baseDate) candidate = new Date(baseDate.getFullYear() + 1, month, date)
    return { day: dayKey(candidate), rest: hit.rest }
  }

  return { rest: text }
}

/** Reads a start time, a time range or a deadline. */
export function takeTime(text: string): { start?: number; end?: number; by?: number; rest: string } {
  // A range: "from 2 to 3:30pm", "2-3pm", "14:00-15:30".
  let hit = take(
    text,
    new RegExp(
      `\\b(from\\s+)?(\\d{1,2})(?:[:.](\\d{2}))?\\s*${MERIDIEM}?\\s*(?:-|–|to|until|till)\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*${MERIDIEM}?(?=\\s|$|[,.!?])`,
      'i',
    ),
  )
  if (hit && (hit.match[1] || hit.match[3] || hit.match[4] || hit.match[6] || hit.match[7])) {
    const endMeridiem = hit.match[7]
    const startMeridiem = hit.match[4] ?? (endMeridiem && Number(hit.match[2]) <= Number(hit.match[5]) ? endMeridiem : undefined)
    const start = toMinutes(Number(hit.match[2]), Number(hit.match[3] ?? 0), startMeridiem)
    let end = toMinutes(Number(hit.match[5]), Number(hit.match[6] ?? 0), endMeridiem)
    if (start !== null && end !== null) {
      if (end <= start) end += 12 * 60
      if (end > start && end - start <= 12 * 60) return { start, end, rest: hit.rest }
    }
  }

  // A deadline: "by 4", "before 5:30pm".
  hit = take(text, new RegExp(`\\b(?:by|before)\\s+(\\d{1,2})(?:[:.](\\d{2}))?\\s*${MERIDIEM}?(?=\\s|$|[,.!?])`, 'i'))
  if (hit) {
    const by = toMinutes(Number(hit.match[1]), Number(hit.match[2] ?? 0), hit.match[3])
    if (by !== null) return { by, rest: hit.rest }
  }

  // "at 6", "@ 6:30 pm".
  hit = take(text, new RegExp(`(?:\\bat|@)\\s*(\\d{1,2})(?:[:.](\\d{2}))?\\s*${MERIDIEM}?(?=\\s|$|[,.!?])`, 'i'))
  if (hit) {
    const start = toMinutes(Number(hit.match[1]), Number(hit.match[2] ?? 0), hit.match[3])
    if (start !== null) return { start, rest: hit.rest }
  }

  // "6pm", "6:30 am".
  hit = take(text, new RegExp(`\\b(\\d{1,2})(?:[:.](\\d{2}))?\\s*${MERIDIEM}(?=\\s|$|[,.!?])`, 'i'))
  if (hit) {
    const start = toMinutes(Number(hit.match[1]), Number(hit.match[2] ?? 0), hit.match[3])
    if (start !== null) return { start, rest: hit.rest }
  }

  // "18:00", "9:30".
  hit = take(text, /\b(\d{1,2}):(\d{2})\b/)
  if (hit) {
    const start = toMinutes(Number(hit.match[1]), Number(hit.match[2]))
    if (start !== null) return { start, rest: hit.rest }
  }

  hit = take(text, /\b(?:at\s+)?(noon|midday|lunchtime)\b/i)
  if (hit) return { start: 12 * 60, rest: hit.rest }

  hit = take(text, /\b(?:in\s+the\s+|this\s+)?(morning|afternoon|evening)\b/i)
  if (hit) {
    const at: Record<string, number> = { morning: 9 * 60, afternoon: 14 * 60, evening: 18 * 60 }
    return { start: at[hit.match[1].toLowerCase()], rest: hit.rest }
  }

  return { rest: text }
}

/** Reads a length: "for 30m", "1.5 hours", "half an hour". */
export function takeLength(text: string): { minutes?: number; rest: string } {
  let hit = take(
    text,
    /\b(?:for\s+)?(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b(?:\s*(?:and\s+)?(\d{1,2})\s*(?:m|min|mins|minutes)\b)?/i,
  )
  if (hit) {
    const minutes = Math.round(Number(hit.match[1]) * 60 + Number(hit.match[2] ?? 0))
    if (minutes > 0) return { minutes, rest: hit.rest }
  }
  hit = take(text, /\b(?:for\s+)?(\d{1,3})\s*(?:m|min|mins|minute|minutes)\b/i)
  if (hit) return { minutes: Number(hit.match[1]), rest: hit.rest }
  hit = take(text, /\b(?:for\s+)?half\s+an?\s+hour\b/i)
  if (hit) return { minutes: 30, rest: hit.rest }
  hit = take(text, /\bfor\s+(?:an|one)\s+hour\b/i)
  if (hit) return { minutes: 60, rest: hit.rest }
  hit = take(text, /\bfor\s+(?:a\s+)?quarter\s+(?:of\s+)?an?\s+hour\b/i)
  if (hit) return { minutes: 15, rest: hit.rest }
  return { rest: text }
}

/** Reads a repeat pattern. */
export function takeRepeat(text: string): { repeat?: Repeat; rest: string } {
  let hit = take(text, /\b(?:every\s*day|everyday|daily|each\s+day)\b/i)
  if (hit) return { repeat: { kind: 'daily', days: [0, 1, 2, 3, 4, 5, 6] }, rest: hit.rest }
  hit = take(text, /\b(?:every\s+weekday|on\s+weekdays|weekdays|every\s+work\s*day|mon(?:day)?\s*(?:-|to)\s*fri(?:day)?)\b/i)
  if (hit) return { repeat: { kind: 'weekdays', days: [1, 2, 3, 4, 5] }, rest: hit.rest }
  hit = take(
    text,
    new RegExp(
      `\\b(?:every|each|on\\s+every)\\s+((?:${WEEKDAY_PATTERN})s?(?:\\s*(?:,|and|&|\\+)\\s*(?:${WEEKDAY_PATTERN})s?)*)\\b`,
      'i',
    ),
  )
  if (hit) {
    const days = [
      ...new Set(
        hit.match[1]
          .split(/\s*(?:,|and|&|\+)\s*/i)
          .map((w) => weekdayIndex(w.replace(/s$/i, '')))
          .filter((d): d is number => d !== undefined),
      ),
    ].sort()
    if (days.length) return { repeat: { kind: 'days', days }, rest: hit.rest }
  }
  hit = take(text, /\bevery\s+week\b|\bweekly\b/i)
  if (hit) return { repeat: { kind: 'days', days: [] }, rest: hit.rest }
  return { rest: text }
}

export function takeTag(text: string): { tag?: string; rest: string } {
  const hit = take(text, /(?:^|\s)#([\p{L}\p{N}_-]{1,24})/u)
  if (!hit) return { rest: text }
  return { tag: hit.match[1].toLowerCase(), rest: hit.rest }
}

// ---------- icons ----------

const ICONS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(gym|workout|lift|weights|exercise)/i, '🏋️'],
  [/\b(run|jog|5k)\b/i, '🏃'],
  [/\b(yoga|stretch|meditat)/i, '🧘'],
  [/\b(swim)/i, '🏊'],
  [/\b(walk|dog)\b/i, '🐕'],
  [/\b(call|phone|ring)\b/i, '📞'],
  [/\b(e-?mails?|inbox|reply|replies)\b/i, '📧'],
  [/\b(report|budget|spreadsheet|excel|numbers|invoice|tax(es)?)\b/i, '📊'],
  [/\b(essay|write|writing|draft|blog|article|thesis|proposal)/i, '✍️'],
  [/\b(study|revise|revision|homework|exam|chapter|lecture|class|course|notes)\b/i, '📚'],
  [/\b(read|book)\b/i, '📖'],
  [/\b(slides?|deck|presentation|present)\b/i, '🖼️'],
  [/\b(design|draw|sketch|paint)\b/i, '🎨'],
  [/\b(code|coding|bug|deploy|pr|review|build|program)/i, '💻'],
  [/\b(meeting|stand-?up|sync|1:1|one-on-one|interview|team)\b/i, '👥'],
  [/\b(groceries|grocery|shopping|shop|buy|store)\b/i, '🛒'],
  [/\b(lunch|dinner|breakfast|cook|meal|eat)\b/i, '🍽️'],
  [/\b(coffee)\b/i, '☕'],
  [/\b(clean|tidy|laundry|dishes|vacuum|chores?)\b/i, '🧺'],
  [/\b(doctor|dentist|gp|appointment|pharmacy|meds|medicine)\b/i, '🩺'],
  [/\b(pay|bill|bank|rent)\b/i, '💳'],
  [/\b(birthday|party|gift|present for)\b/i, '🎂'],
  [/\b(flight|travel|trip|pack|train|airport)\b/i, '🧳'],
  [/\b(sleep|nap|bed)\b/i, '😴'],
  [/\b(music|practice|guitar|piano)\b/i, '🎸'],
  [/\b(plant|garden|water the)\b/i, '🪴'],
  [/\b(car|drive|mechanic)\b/i, '🚗'],
  [/\b(mum|mom|dad|family|friend|sister|brother|grandma|grandpa)\b/i, '💛'],
  [/\b(plan|planning|organi[sz]e)\b/i, '🗂️'],
  [/\b(morning)\b/i, '☀️'],
]

export function guessEmoji(title: string): string {
  for (const [pattern, icon] of ICONS) if (pattern.test(title)) return icon
  return '📝'
}

/** A first guess at how long something takes, when no length is given. */
export function guessMinutes(title: string): number {
  const t = title.toLowerCase()
  if (/\b(report|essay|thesis|proposal|study|revise|homework|code|build|project|assignment)/.test(t)) return 90
  if (/\b(slides?|deck|presentation|write|draft|design|meeting|workout|gym|review)/.test(t)) return 60
  if (/\b(run|yoga|swim|lunch|dinner|cook|groceries|shopping|clean)/.test(t)) return 45
  if (/\b(emails?|inbox|messages|call|laundry|walk|dog|read|admin|tidy|pay|book)/.test(t)) return 30
  if (/\b(text|reply|water|pill|meds|bin|trash)/.test(t)) return 10
  return 30
}

const FIXED_HINT =
  /\b(meeting|appointment|appt|class|lecture|seminar|doctor|dentist|interview|stand-?up|flight|train|lunch with|dinner with|coffee with|drinks with|call with|meet\b|session with|exam)\b/i

const LEADING = [
  /^(?:please\s+)?(?:can you\s+|could you\s+)?(?:add|put|schedule|book|create|make)\s+(?:a\s+task\s+(?:to|for)\s+)?/i,
  /^(?:remind\s+me\s+(?:to|about)\s+|remind\s+me\s+)/i,
  /^(?:i\s+(?:need|have|want|ought)\s+to\s+|i'?ve\s+got\s+to\s+|i\s+gotta\s+|i\s+should\s+|i\s+must\s+|i'?ll\s+|i\s+will\s+|need\s+to\s+|have\s+to\s+|gotta\s+)/i,
  /^(?:don'?t\s+forget\s+(?:to\s+)?)/i,
  /^(?:and\s+|then\s+|also\s+|first\s+|after\s+that\s+|later\s+|next\s+)/i,
]

/** Tidies what is left after the date, time and tag are taken out. */
export function cleanTitle(text: string): string {
  let t = text.replace(/\s+/g, ' ').trim()
  for (let i = 0; i < 3; i++) for (const pattern of LEADING) t = t.replace(pattern, '').trim()
  t = t
    .replace(/\s+(?:first|next|after that|afterwards|later|too|as well|asap|please)$/i, '')
    .replace(/\s+(?:on|at|by|for|in|to|from|the|and|then|please)$/i, '')
    .replace(/\s+(?:on|at|by|for|in|to|from|the|and|then|please)$/i, '')
    .replace(/^(?:to|on|at)\s+/i, '')
    .replace(/[\s,;:.!-]+$/g, '')
    .replace(/^[\s,;:.!-]+/g, '')
    .trim()
  if (!t) return ''
  return t[0].toUpperCase() + t.slice(1)
}

/** Picks a leading emoji off a title, if the person typed one. */
function takeLeadingEmoji(text: string): { emoji?: string; rest: string } {
  const match = /^\s*(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*)\s*/u.exec(text)
  if (!match) return { rest: text }
  return { emoji: match[1], rest: text.slice(match[0].length) }
}

export function parseTask(input: string, base: DayKey = today()): ParsedTask {
  let text = ` ${input.trim()} `
  const lead = takeLeadingEmoji(text)
  text = lead.rest

  const tag = takeTag(text)
  text = tag.rest
  const repeat = takeRepeat(text)
  text = repeat.rest
  const length = takeLength(text)
  text = length.rest
  const day = takeDay(text, base)
  text = day.rest
  const time = takeTime(text)
  text = time.rest

  let start = time.start
  if (start === undefined && day.evening) start = 20 * 60
  const minutes = length.minutes ?? (time.end !== undefined && start !== undefined ? time.end - start : undefined)

  const title = cleanTitle(text) || cleanTitle(input) || 'New task'
  return {
    title,
    emoji: lead.emoji ?? guessEmoji(title),
    tag: tag.tag,
    day: day.day,
    start,
    minutes,
    by: time.by,
    repeat: repeat.repeat,
    fixed: start !== undefined && FIXED_HINT.test(input),
  }
}

export function describeRepeat(repeat: Repeat): string {
  if (repeat.kind === 'daily') return 'every day'
  if (repeat.kind === 'weekdays') return 'every weekday'
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  if (!repeat.days.length) return 'every week'
  return `every ${repeat.days.map((d) => names[d]).join(', ')}`
}

export function repeatsOn(repeat: Repeat, day: DayKey): boolean {
  const w = weekday(day)
  if (repeat.kind === 'daily') return true
  if (repeat.kind === 'weekdays') return w >= 1 && w <= 5
  return repeat.days.includes(w)
}
