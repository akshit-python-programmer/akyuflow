/**
 * The planner that runs on this device: "Plan my day" and "Replan from now".
 *
 * Fixed events never move. Everything else is packed in the order given,
 * from now (or the start of the day), stepping around what is already on the
 * calendar, in five-minute steps. If an order misses a deadline, the plan with
 * the earliest deadlines first is tried, and the one that misses less wins.
 * Work that will not fit before the end of the day goes to tomorrow's list.
 */

import { addDays, ceilTo, timeLabel, type DayKey } from './dates'
import { guessMinutes, parseTask } from './parse'
import type { Task } from './types'

export interface Block {
  start: number
  end: number
}

export interface PlanItem {
  key: string
  title: string
  emoji: string
  tag?: string
  minutes: number
  day: DayKey
  /** None when it goes on that day's list without a time (another day, or no room). */
  start?: number
  fixed: boolean
  by?: number
  late: boolean
  /** Moved to tomorrow because the day was full. */
  spilled: boolean
}

/** Splits "report first, then emails, slides by 4, gym at 6" into its parts. */
export function splitDay(text: string): string[] {
  return text
    .replace(/^\s*(?:plan\s+(?:my|the)\s+day|today\s+i\s+(?:need|have|want)\s+to|my\s+day)\s*[:,-]?\s*/i, '')
    .split(/\n|[;•]|,(?!\d)|\s+(?:and\s+then|then|after\s+that|afterwards|followed\s+by)\s+|\.\s+(?=[A-Za-z])/i)
    .map((part) => part.replace(/^\s*(?:[-*]|\d+[.)])\s*/, '').trim())
    .filter((part) => part.length > 1)
}

/** Busy blocks on a day from tasks already there and not finished. */
export function busyOn(tasks: readonly Task[], day: DayKey, except: ReadonlySet<string> = new Set()): Block[] {
  return tasks
    .filter((t) => !t.repeat && t.day === day && t.start !== undefined && !t.done && !except.has(t.id))
    .map((t) => ({ start: t.start!, end: t.start! + t.minutes }))
}

/** The first start at or after `from` where `length` fits around `busy`. */
export function firstFit(busy: readonly Block[], from: number, length: number): number {
  let start = ceilTo(from)
  for (let guard = 0; guard < 200; guard++) {
    const clash = busy.find((b) => start < b.end && start + length > b.start)
    if (!clash) return start
    start = ceilTo(clash.end)
  }
  return start
}

interface Flexible {
  key: string
  minutes: number
  by?: number
  order: number
}

/** Packs flexible work in the given order. Returns starts by key; what misses the day is left out. */
function pack(items: readonly Flexible[], busy: readonly Block[], from: number, dayEnd: number) {
  const taken = [...busy]
  const starts = new Map<string, number>()
  let cursor = from
  let late = 0
  for (const item of items) {
    const start = firstFit(taken, cursor, item.minutes)
    if (start + item.minutes > dayEnd) continue
    starts.set(item.key, start)
    taken.push({ start, end: start + item.minutes })
    cursor = start + item.minutes
    if (item.by !== undefined && cursor > item.by) late++
  }
  return { starts, late }
}

function bestPack(items: readonly Flexible[], busy: readonly Block[], from: number, dayEnd: number) {
  const asGiven = pack(items, busy, from, dayEnd)
  if (asGiven.late === 0) return asGiven
  const byDeadline = [...items].sort((a, b) => (a.by ?? Infinity) - (b.by ?? Infinity) || a.order - b.order)
  const sorted = pack(byDeadline, busy, from, dayEnd)
  return sorted.late < asGiven.late ? sorted : asGiven
}

export interface DayPlan {
  items: PlanItem[]
  /** One line Akyu says about it. */
  summary: string
}

/** Turns what someone says about their day into a plan for `day`, starting no earlier than `from`. */
export function planDay(
  text: string,
  options: { tasks: readonly Task[]; day: DayKey; from: number; dayEnd: number },
): DayPlan | null {
  const parts = splitDay(text)
  if (!parts.length) return null
  const { day, from, dayEnd, tasks } = options

  const parsed = parts.slice(0, 16).map((part, i) => {
    const p = parseTask(part, day)
    return {
      key: `p${i}`,
      order: i,
      title: p.title,
      emoji: p.emoji,
      tag: p.tag,
      minutes: Math.max(5, Math.min(p.minutes ?? guessMinutes(p.title), 8 * 60)),
      day: p.day ?? day,
      at: p.start,
      by: p.by,
      fixed: p.start !== undefined,
    }
  })

  const busy = busyOn(tasks, day)
  for (const p of parsed) if (p.day === day && p.at !== undefined) busy.push({ start: p.at, end: p.at + p.minutes })

  const flexible = parsed.filter((p) => p.day === day && p.at === undefined)
  const { starts } = bestPack(flexible, busy, from, dayEnd)

  const items: PlanItem[] = parsed.map((p) => {
    const onDay = p.day === day
    const start = !onDay ? undefined : p.at ?? starts.get(p.key)
    const spilled = onDay && start === undefined
    return {
      key: p.key,
      title: p.title,
      emoji: p.emoji,
      tag: p.tag,
      minutes: p.minutes,
      day: spilled ? addDays(day, 1) : p.day,
      start,
      fixed: p.fixed,
      by: p.by,
      late: p.by !== undefined && start !== undefined && start + p.minutes > p.by,
      spilled,
    }
  })

  items.sort((a, b) => {
    if (a.day !== b.day) return a.day < b.day ? -1 : 1
    if (a.start !== undefined && b.start !== undefined) return a.start - b.start
    return a.start !== undefined ? -1 : b.start !== undefined ? 1 : 0
  })

  const timed = items.filter((i) => i.start !== undefined)
  const first = timed[0]
  const last = timed[timed.length - 1]
  const spilled = items.filter((i) => i.spilled).length
  const late = items.filter((i) => i.late)
  const lateOne = late[0]
  let summary = first
    ? `Here’s your day: ${timed.length} ${timed.length === 1 ? 'thing' : 'things'} from ${timeLabel(first.start!)} to ${timeLabel(last.start! + last.minutes)}.`
    : 'I put these on your list.'
  if (first && first !== lateOne) summary += ` ${first.emoji} ${first.title} first.`
  if (lateOne?.start !== undefined && lateOne.by !== undefined) {
    summary += ` ${lateOne.title} needs until ${timeLabel(lateOne.start + lateOne.minutes)}, past its ${timeLabel(lateOne.by)} deadline. Trim it a little, or start now.`
  }
  if (spilled) summary += ` ${spilled === 1 ? 'One thing didn’t' : `${spilled} things didn’t`} fit, so ${spilled === 1 ? 'it goes' : 'they go'} to tomorrow.`
  return { items, summary }
}

export interface Move {
  id: string
  title: string
  emoji: string
  from?: number
  to?: number
  toDay?: DayKey
}

/**
 * Replan from now: unfinished, movable work that is behind (or would clash
 * with now plus `lost` minutes) is packed again from now, around fixed events.
 * What no longer fits moves to tomorrow's list.
 */
export function replanFrom(options: {
  tasks: readonly Task[]
  day: DayKey
  now: number
  lost?: number
  dayEnd: number
  runningTaskId?: string
}): Move[] {
  const { tasks, day, now, dayEnd } = options
  const from = ceilTo(now + (options.lost ?? 0))
  const movable = tasks
    .filter(
      (t) =>
        !t.repeat &&
        t.day === day &&
        !t.done &&
        !t.fixed &&
        t.start !== undefined &&
        t.id !== options.runningTaskId &&
        t.start + t.minutes > now - 24 * 60,
    )
    .sort((a, b) => a.start! - b.start!)
  // Everything from the first piece of movable work that is now behind (or starts before `from`) moves.
  const firstBehind = movable.findIndex((t) => t.start! < from)
  if (firstBehind === -1) return []
  const toMove = movable.slice(firstBehind)
  const moving = new Set(toMove.map((t) => t.id))
  const busy = busyOn(tasks, day, moving)
  // A running timer holds its own block until it ends.
  const { starts } = bestPack(
    toMove.map((t, i) => ({ key: t.id, minutes: t.minutes, order: i })),
    busy,
    from,
    dayEnd,
  )
  return toMove
    .map((t) => {
      const to = starts.get(t.id)
      return to === undefined
        ? { id: t.id, title: t.title, emoji: t.emoji, from: t.start, toDay: addDays(day, 1) }
        : { id: t.id, title: t.title, emoji: t.emoji, from: t.start, to }
    })
    .filter((m) => m.toDay || m.to !== m.from)
}

/** "Report · 2:00 pm → 3:10 pm" for a move. */
export function describeMove(move: Move): string {
  const from = move.from !== undefined ? timeLabel(move.from) : 'no time'
  const to = move.toDay ? 'tomorrow' : move.to !== undefined ? timeLabel(move.to) : 'no time'
  return `${move.title} · ${from} → ${to}`
}

/** Minutes of work left today that has no time yet. */
export function unscheduledMinutes(tasks: readonly Task[], day: DayKey): number {
  return tasks
    .filter((t) => !t.repeat && t.day === day && !t.done && t.start === undefined && !t.parentId)
    .reduce((sum, t) => sum + t.minutes, 0)
}


/** Gives today's unscheduled work a time, from now, around what is already on the calendar. */
export function fitUnscheduled(options: { tasks: readonly Task[]; day: DayKey; from: number; dayEnd: number }): Move[] {
  const { tasks, day, from, dayEnd } = options
  const loose = tasks
    .filter((t) => !t.repeat && t.day === day && !t.done && t.start === undefined && !t.link && !tasks.some((s) => s.parentId === t.id))
    .sort((a, b) => a.order - b.order)
  if (!loose.length) return []
  const { starts } = bestPack(
    loose.map((t, i) => ({ key: t.id, minutes: t.minutes, order: i })),
    busyOn(tasks, day),
    from,
    dayEnd,
  )
  return loose.map((t) => {
    const to = starts.get(t.id)
    return to === undefined
      ? { id: t.id, title: t.title, emoji: t.emoji, toDay: addDays(day, 1) }
      : { id: t.id, title: t.title, emoji: t.emoji, to }
  })
}
