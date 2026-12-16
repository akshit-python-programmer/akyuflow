/**
 * What Akyu understands when you talk or type to it, and the changes it
 * suggests. Nothing changes until you press Apply; one Undo takes it back.
 *
 * This is the on-device brain: plain rules that cover the things people ask
 * most ("push gym to tomorrow", "I lost an hour", "break the essay into
 * steps", "add call mum on Sunday at 6", "what's left this week", "summarise
 * my day"). The Windows app sends what you say to a cloud AI with a short
 * picture of your day; a cloud brain can replace `understand` here with the
 * same Reply shape, and the rest of the app will not notice.
 */

import {
  addDays,
  dayKey,
  dayLabel,
  durationLabel,
  mondayOf,
  nowMinutes,
  timeLabel,
  today,
  type DayKey,
} from './dates'
import { nextUp } from './focus'
import { cleanTitle, describeRepeat, parseTask, takeDay, takeLength, takeTime } from './parse'
import { planDay, replanFrom, splitDay } from './planner'
import { commit, newId, nextOrder, removeTask, updateTask } from './store'
import { materializeRepeats, stepTasks, taskFrom } from './tasks'
import type { Note, State, Task } from './types'
import type { View } from './ui'

export type Op =
  | { type: 'add'; task: Task }
  | { type: 'update'; id: string; patch: Partial<Task> }
  | { type: 'delete'; id: string }
  | { type: 'note'; note: Note }
  | { type: 'name'; name: string }

export interface ChangeLine {
  emoji: string
  title: string
  from?: string
  to?: string
}

export interface Change {
  ops: Op[]
  lines: ChangeLine[]
  /** What the bar says once it is applied. */
  done: string
}

export type Action =
  | { type: 'focus'; taskId?: string; title?: string; minutes?: number }
  | { type: 'break'; minutes: number }
  | { type: 'plan'; text: string }
  | { type: 'write' }
  | { type: 'view'; view: View }
  | { type: 'hide' }

export interface Reply {
  say: string
  change?: Change
  action?: Action
  happy?: boolean
}

// ---------- applying ----------

export function applyOps(state: State, ops: readonly Op[]): State {
  let next = state
  for (const op of ops) {
    if (op.type === 'add') next = { ...next, tasks: [...next.tasks, op.task] }
    else if (op.type === 'update') next = { ...next, tasks: updateTask(next.tasks, op.id, op.patch) }
    else if (op.type === 'delete') next = { ...next, tasks: removeTask(next.tasks, op.id) }
    else if (op.type === 'note') next = { ...next, notes: [...next.notes, op.note] }
    else if (op.type === 'name') next = { ...next, settings: { ...next.settings, name: op.name } }
  }
  if (ops.some((op) => op.type === 'add' && op.task.repeat)) next = materializeRepeats(next)
  return next
}

export function applyChange(change: Change) {
  commit(change.done, (state) => applyOps(state, change.ops))
}

// ---------- reading what was said ----------

const STOP = new Set(
  (
    'the a an my to for on at in of and it i me is this that with be please can you could would will just so up off out about im ' +
    'some its our your we us all any be been do does did get got let lets go going want need like feel feeling really ' +
    'today tomorrow tonight week weekend next later now morning afternoon evening am pm min mins minute minutes hour hours ' +
    'move push shift bump reschedule postpone put delay change cancel remove delete drop scrap skip done finish finished ' +
    'completed complete mark start begin focus work working rename break split steps step into small smaller chunk chunks ' +
    'task tasks thing things wiped tired exhausted knackered drained same time from until till by before after then ' +
    'monday tuesday wednesday thursday friday saturday sunday mon tue tues wed thu thur thurs fri sat sun ' +
    'add remind schedule book timer one two three half an hour also again back'
  ).split(' '),
)

function stem(word: string): string {
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1)
  return word
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map(stem)
}

function significant(text: string): string[] {
  return words(text).filter((w) => !STOP.has(w) && w.length > 1)
}

/** The task someone means, from the words they used. */
export function findTask(
  text: string,
  tasks: readonly Task[],
  options: { includeDone?: boolean } = {},
): Task | undefined {
  const wanted = significant(text)
  if (!wanted.length) return undefined
  const day = today()
  let best: { task: Task; score: number } | undefined
  for (const task of tasks) {
    if (task.repeat || task.link) continue
    if (task.done && !options.includeDone) continue
    const title = words(`${task.title} ${task.tag ?? ''}`)
    if (!title.length) continue
    let hits = 0
    for (const w of wanted) {
      if (title.includes(w)) hits += 1
      else if (w.length >= 4 && title.some((t) => t.length >= 4 && (t.startsWith(w) || w.startsWith(t)))) hits += 0.7
    }
    if (hits === 0) continue
    let score = hits / Math.max(title.length, 1) + hits * 0.5
    if (task.day === day) score += 0.3
    else if (task.day && task.day > day) score += 0.15
    if (task.start !== undefined) score += 0.05
    if (task.parentId) score -= 0.1
    if (!best || score > best.score) best = { task, score }
  }
  return best?.task
}

/** "Today 6 pm", "Tomorrow", "Inbox". */
export function where(day?: DayKey, start?: number): string {
  if (!day) return 'Inbox'
  return start === undefined ? dayLabel(day) : `${dayLabel(day)} ${timeLabel(start)}`
}

function empathy(lower: string): string {
  if (/\b(wiped|tired|exhausted|knackered|drained|sleepy|burn(t|ed) out|no energy)\b/.test(lower)) return 'Rest up. '
  if (/\b(stressed|overwhelmed|anxious|too much|panick?ing|freaking out)\b/.test(lower)) return 'Okay. One thing at a time. '
  if (/\b(sick|ill|unwell|headache|migraine|not feeling (well|great))\b/.test(lower)) return 'Feel better. '
  if (/\b(busy|swamped|slammed|snowed under)\b/.test(lower)) return 'Got it. '
  return ''
}

function list(items: readonly string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

const NUMBER_WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, half: 0.5 }

/** "an hour", "half an hour", "40 minutes", "1.5 hours". */
function lostMinutes(lower: string): number | undefined {
  const match = /\b(?:lost|wasted|lose|missed|behind by|late by)\s+(?:about\s+|like\s+|around\s+)?(half an?|an?|one|two|three|four|\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/.exec(lower)
  if (!match) return undefined
  const amount = match[1].startsWith('half') ? 0.5 : (NUMBER_WORDS[match[1]] ?? Number(match[1]))
  return Math.round(/^h/.test(match[2]) ? amount * 60 : amount)
}

// ---------- the replies ----------

function overview(state: State): string {
  const day = today()
  const open = state.tasks.filter((t) => !t.repeat && t.day === day && !t.done && !t.parentId)
  const done = state.tasks.filter((t) => !t.repeat && t.day === day && t.done && !t.parentId)
  if (!open.length && !done.length) return 'Your day is empty so far. Tell me what’s on and I’ll fit it into time.'
  if (!open.length) return `All done for today: ${plural(done.length, 'thing')} finished. Nice.`
  const next = nextUp(state)
  return `${plural(open.length, 'thing')} left today${done.length ? `, ${done.length} done` : ''}.${next ? ` Next up: ${next.emoji} ${next.title}${next.start !== undefined ? ` at ${timeLabel(next.start)}` : ''}.` : ''}`
}

/** "You finished 3 tasks and focused for 3 h 10 min..." for a day. */
export function summarise(state: State, day: DayKey = today()): string {
  const done = state.tasks.filter((t) => !t.repeat && t.done && t.doneAt && dayKey(new Date(t.doneAt)) === day)
  const sessions = state.sessions.filter((s) => dayKey(new Date(s.start)) === day)
  const focused = sessions.reduce((sum, s) => sum + (s.end - s.start) / 60_000, 0)
  const open = state.tasks.filter((t) => !t.repeat && t.day === day && !t.done && !t.parentId && !t.link)
  const isToday = day === today()
  const when = isToday ? 'Today' : dayLabel(day) === 'Yesterday' ? 'Yesterday' : `On ${dayLabel(day)}`

  if (!done.length && focused < 1) {
    return isToday
      ? `Nothing logged yet today${open.length ? `, with ${plural(open.length, 'thing')} still on your list` : ''}. Starting the first one is the hardest part; it doesn’t need to be big.`
      : `${when} was a quiet one in Akyu: no finished tasks or focus sessions. That’s allowed.`
  }

  const parts: string[] = []
  const top = done.filter((t) => !t.parentId).slice(0, 3).map((t) => t.title)
  parts.push(
    `${when} you finished ${plural(done.length, 'task')}${top.length ? ` (${list(top)}${done.length > top.length ? ' and more' : ''})` : ''}` +
      (focused >= 1 ? ` and focused for ${durationLabel(focused)}.` : '.'),
  )

  const byTag = new Map<string, number>()
  for (const s of sessions) byTag.set(s.tag ?? '', (byTag.get(s.tag ?? '') ?? 0) + (s.end - s.start) / 60_000)
  const topTag = [...byTag].filter(([tag]) => tag).sort((a, b) => b[1] - a[1])[0]
  if (topTag && byTag.size > 1) parts.push(`Most of it went to #${topTag[0]}.`)

  const longest = [...sessions].sort((a, b) => b.end - b.start - (a.end - a.start))[0]
  if (longest && longest.end - longest.start >= 20 * 60_000) {
    parts.push(`Your longest stretch was ${longest.title}, ${durationLabel((longest.end - longest.start) / 60_000)} in one go.`)
  }

  if (open.length) {
    parts.push(
      isToday
        ? `${plural(open.length, 'thing')} still open; anything you don’t get to rolls over to tomorrow by itself.`
        : `${plural(open.length, 'thing')} rolled over.`,
    )
  } else if (isToday) {
    parts.push('Everything on today’s list is done. Go easy for the rest of it.')
  }
  return parts.join(' ')
}

function whatsLeft(state: State, lower: string): string {
  const day = today()
  if (/\bweek\b/.test(lower)) {
    const end = addDays(mondayOf(day), 6)
    const open = state.tasks.filter((t) => !t.repeat && !t.done && !t.parentId && t.day && t.day >= day && t.day <= end)
    if (!open.length) return 'Nothing left for this week. The rest of it is yours.'
    const byDay = new Map<DayKey, Task[]>()
    for (const t of open) byDay.set(t.day!, [...(byDay.get(t.day!) ?? []), t])
    const lines = [...byDay]
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([d, ts]) => `${dayLabel(d)}: ${ts.length > 3 ? `${ts.slice(0, 3).map((t) => t.title).join(', ')} and ${ts.length - 3} more` : list(ts.map((t) => t.title))}`)
    const minutes = open.filter((t) => !t.fixed).reduce((sum, t) => sum + t.minutes, 0)
    return `${plural(open.length, 'thing')} left this week, about ${durationLabel(minutes)}. ${lines.join('. ')}.`
  }
  const target = /\btomorrow\b/.test(lower) ? addDays(day, 1) : day
  const open = state.tasks
    .filter((t) => !t.repeat && !t.done && !t.parentId && t.day === target && !t.link)
    .sort((a, b) => (a.start ?? 9999) - (b.start ?? 9999) || a.order - b.order)
  const label = target === day ? 'today' : 'tomorrow'
  if (!open.length) return target === day ? 'Nothing left today. Well done.' : 'Nothing on tomorrow yet.'
  const minutes = open.filter((t) => !t.fixed).reduce((sum, t) => sum + t.minutes, 0)
  const named = open.slice(0, 5).map((t) => (t.start !== undefined ? `${t.title} (${timeLabel(t.start)})` : t.title))
  const names = open.length > 5 ? `${named.join(', ')} and ${open.length - 5} more` : list(named)
  return `${plural(open.length, 'thing')} left ${label}: ${names}.${minutes ? ` About ${durationLabel(minutes)} of work.` : ''}`
}

function moveReply(task: Task, toDay: DayKey | undefined, toStart: number | undefined, prefix: string): string {
  const sameTime = toStart !== undefined && toStart === task.start && toDay !== task.day
  if (sameTime) return `${prefix}I’ll move it to ${dayLabel(toDay!).toLowerCase()}, same time.`
  return `${prefix}I’ll move ${task.title} to ${where(toDay, toStart).replace(/^(Today|Tomorrow|Yesterday)/, (m) => m.toLowerCase())}.`
}

const SHIFT = /\b(?:(an?|one|two|half an?|\d+)\s*(hours?|hrs?|h|minutes?|mins?|m)\s+)?(later|earlier)\b|\bby\s+(an?|one|two|half an?|\d+)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/

function shiftMinutes(lower: string): number | undefined {
  const match = SHIFT.exec(lower)
  if (!match) return undefined
  const amountWord = match[1] ?? match[4]
  const unit = match[2] ?? match[5]
  const amount = amountWord ? (amountWord.startsWith('half') ? 0.5 : (NUMBER_WORDS[amountWord] ?? Number(amountWord))) : 1
  let minutes = unit ? (/^h/.test(unit) ? amount * 60 : amount) : 60
  if (match[3] === 'earlier') minutes = -minutes
  return Math.round(minutes)
}

export function understand(input: string, state: State): Reply {
  const text = input.trim().replace(/^(hey |ok |okay |so )?akyu[,!.]?\s*/i, '')
  const lower = text.toLowerCase().replace(/’/g, "'")
  const tasks = state.tasks
  const day = today()
  const now = nowMinutes()
  const prefix = empathy(lower)

  if (!text) return { say: 'I’m here. What do you need?' }

  // Small talk.
  if (/^(hi|hey|hello|hiya|yo|morning|good (morning|afternoon|evening))\b[\s!.,]*(akyu)?[\s!.]*$/.test(lower)) {
    const name = state.settings.name ? `, ${state.settings.name}` : ''
    return { say: `Hi${name}! ${overview(state)}`, happy: true }
  }
  if (/^(thanks|thank you|ty|cheers|nice|great|cool|perfect|awesome)\b[\s!.]*(akyu)?[\s!.]*$/.test(lower)) {
    return { say: 'Any time.', happy: true }
  }
  if (/\b(help|what can you do|how do (i|you) use)\b/.test(lower)) {
    return {
      say: 'I can plan your day from one sentence, move things ("push gym to tomorrow"), add tasks ("call mum Sunday at 6"), replan when you lose time, break a big task into steps, run your focus timer and breaks, and summarise your day.',
    }
  }
  if (/\b(hide|go away|leave me alone|be quiet for)\b/.test(lower)) {
    return { say: 'Okay. I’ll hide for an hour.', action: { type: 'hide' } }
  }
  if (/\b(fix|polish|rewrite|improve)\b.*\b(message|text|email|reply|writing)\b/.test(lower)) {
    return { say: 'Paste or type your message and pick a style.', action: { type: 'write' } }
  }

  // Memory and name.
  const name = /\b(?:call me|my name is|i'm called)\s+([\p{L}][\p{L}' -]{0,24})$/iu.exec(text)
  if (name) {
    const value = cleanTitle(name[1]).split(' ').slice(0, 2).join(' ')
    return {
      say: `Nice to meet you, ${value}.`,
      happy: true,
      change: { ops: [{ type: 'name', name: value }], lines: [{ emoji: '👋', title: `Call you ${value}` }], done: `I’ll call you ${value}` },
    }
  }
  if (/\bwhat do you (know|remember) about me\b|\bwhat have you (noted|remembered)\b/.test(lower)) {
    if (!state.notes.length) return { say: 'Nothing yet. Tell me how you like things and I’ll remember. You can read or delete every note in Settings.' }
    return { say: `Here’s what I’ve noted: ${state.notes.map((n) => n.text).join(' · ')}. You can delete any of it in Settings.` }
  }
  const remember = /^(?:please\s+)?(?:remember|note|keep in mind|don't forget)(?:\s+that)?\s+(.{3,})$/i.exec(text)
  const preference = /^(i\s+(?:like|prefer|love|hate|work best|focus best|usually|always|never|tend to|can't|cannot|struggle)\b.{3,})$/i.exec(text)
  if ((remember && !/\bto\b\s/.test(remember[1].slice(0, 3))) || preference) {
    const note = (remember ? remember[1] : preference![1]).replace(/[.!]+$/, '')
    const noteText = note[0].toUpperCase() + note.slice(1)
    return {
      say: 'Got it. I’ll keep that in mind.',
      change: {
        ops: [{ type: 'note', note: { id: newId('n'), text: noteText, createdAt: Date.now() } }],
        lines: [{ emoji: '🗒️', title: noteText }],
        done: 'Noted',
      },
    }
  }

  // Questions about the day.
  if (/\b(summari[sz]e|recap|sum up|how did (i|my day|today) go|what did i (do|get done))\b/.test(lower)) {
    const target = /\byesterday\b/.test(lower) ? addDays(day, -1) : day
    return { say: summarise(state, target), happy: true }
  }
  if (/\bwhat('s| is)? (left|remaining|still to do|on|planned)\b|\bwhat do i (have|need to do)\b|\bdo i have anything\b|\bhow much is left\b/.test(lower)) {
    return { say: whatsLeft(state, lower) }
  }
  if (/\bwhat('s| is) next\b|\bup next\b|\bwhat now\b|\bwhat should i do( now| next)?\b/.test(lower)) {
    const next = nextUp(state)
    if (!next) return { say: 'Nothing waiting on today’s list. Want to plan something, or take it easy?' }
    return {
      say: `Next up: ${next.emoji} ${next.title}${next.start !== undefined ? ` at ${timeLabel(next.start)}` : ''}, about ${durationLabel(next.minutes)}. Say “start” and I’ll time it.`,
    }
  }

  // Replan.
  const lost = lostMinutes(lower)
  if (lost !== undefined || /\b(running (late|behind)|behind schedule|replan|re-plan|fix the rest|reshuffle|i'm behind|overslept)\b/.test(lower)) {
    const moves = replanFrom({ tasks, day, now, dayEnd: state.settings.dayEnd, runningTaskId: state.focus?.taskId })
    if (!moves.length) {
      return {
        say: `${prefix || 'No problem. '}Nothing on today’s calendar is behind, so there’s nothing to move. Want me to plan what’s still unscheduled?`,
      }
    }
    const spilled = moves.filter((m) => m.toDay)
    return {
      say: `${prefix || 'No problem. '}Here’s the rest of today from now${spilled.length ? `; ${plural(spilled.length, 'thing')} won’t fit and ${spilled.length === 1 ? 'goes' : 'go'} to tomorrow` : ''}.`,
      change: {
        ops: moves.map((m) => ({
          type: 'update' as const,
          id: m.id,
          patch: m.toDay ? { day: m.toDay, start: undefined } : { start: m.to },
        })),
        lines: moves.map((m) => ({
          emoji: m.emoji,
          title: m.title,
          from: m.from !== undefined ? timeLabel(m.from) : undefined,
          to: m.toDay ? 'Tomorrow' : timeLabel(m.to!),
        })),
        done: 'Replanned the rest of today',
      },
    }
  }

  // Steps.
  const stepAsk = /\b(?:break|split|chunk|divide)\s+(?:down\s+)?(.+?)\s+(?:down\s+)?(?:into|in)\s+(?:some\s+|small(?:er)?\s+|little\s+|tiny\s+|bite.?sized\s+)*(?:steps?|parts?|pieces|chunks?|tasks?)\b|\bsteps for\s+(.+)|\bbreak\s+(?:down\s+)?(.+?)\s+down\b|\bbreak down\s+(.+)/i.exec(text)
  if (stepAsk) {
    const phrase = (stepAsk[1] ?? stepAsk[2] ?? stepAsk[3] ?? stepAsk[4] ?? '').replace(/[.!?]+$/, '')
    const found = findTask(phrase, tasks)
    const parent =
      found ??
      taskFrom(parseTask(/^(the|my|a|an)\s/i.test(phrase) ? phrase.replace(/^(the|my|a|an)\s+/i, '') : phrase, day), tasks, day)
    if (found && tasks.some((t) => t.parentId === found.id && !t.done)) {
      return { say: `${found.title} already has steps. Open it on your list to see them.` }
    }
    const steps = stepTasks(parent, found ? tasks : [...tasks, parent])
    const ops: Op[] = [...(found ? [] : [{ type: 'add' as const, task: parent }]), ...steps.map((task) => ({ type: 'add' as const, task }))]
    return {
      say: `${prefix}Here’s ${parent.title.toLowerCase().startsWith('the ') ? parent.title : parent.title} in ${steps.length} small steps. The first one takes ${durationLabel(steps[0].minutes)}.`,
      change: {
        ops,
        lines: steps.map((s) => ({ emoji: s.emoji, title: s.title, to: durationLabel(s.minutes) })),
        done: `Broke ${parent.title} into steps`,
      },
    }
  }

  // Breaks.
  const breakAsk = /\b(?:take|start|have|need|grab)\s+(?:a\s+|an?\s+)?(?:(\d{1,2})[- ]?(?:min(?:ute)?s?)?\s+)?break\b|^break(?:\s+for)?\s*(\d{1,2})?/i.exec(lower)
  if (breakAsk) {
    const asked = Number(breakAsk[1] ?? breakAsk[2] ?? takeLength(lower).minutes ?? 5)
    const minutes = [5, 10, 15].reduce((best, m) => (Math.abs(m - asked) < Math.abs(best - asked) ? m : best), 5)
    return { say: `${prefix}Good idea. ${minutes} minutes; I’ll nap and call you back.`, action: { type: 'break', minutes } }
  }

  // Start a timer.
  const startAsk = /^(?:let's\s+|lets\s+|ok\s+|okay\s+)?(?:start|begin|focus on|work on|time|do)\b(.*)$|\b(?:timer|pomodoro)\b(.*)$/i.exec(text)
  if (startAsk) {
    const rest = (startAsk[1] ?? startAsk[2] ?? '').trim()
    const length = takeLength(rest)
    const minutes = length.minutes
    const target = length.rest.replace(/\b(a|an|the|timer|focus|session|for|on|with|now)\b/gi, ' ').trim()
    const found = target ? findTask(target, tasks) : nextUp(state)
    if (found) {
      return {
        say: `${prefix}Starting ${found.emoji} ${found.title}${minutes ? ` for ${durationLabel(minutes)}` : ''}. You’ve got this.`,
        action: { type: 'focus', taskId: found.id, minutes },
        happy: true,
      }
    }
    const title = cleanTitle(target) || 'Focus'
    return {
      say: `Starting a ${durationLabel(minutes ?? state.settings.focusMinutes)} timer${title !== 'Focus' ? ` for ${title}` : ''}.`,
      action: { type: 'focus', title, minutes: minutes ?? state.settings.focusMinutes },
    }
  }

  // Done.
  const doneAsk = /\b(?:i\s+)?(?:(?:just\s+)?(?:finished|completed|did|done with|wrapped up|got through)|mark\s+(.+?)\s+(?:as\s+)?(?:done|complete|finished))\b/i.exec(text)
  if (doneAsk || /\b(is|are) done\b|^done\b/i.test(lower)) {
    const found = findTask(text, tasks) ?? (state.focus?.taskId ? tasks.find((t) => t.id === state.focus!.taskId) : undefined)
    if (!found) return { say: 'Which one did you finish? I couldn’t find it on your list.' }
    return {
      say: `Nice! I’ll tick off ${found.emoji} ${found.title}.`,
      happy: true,
      change: {
        ops: [{ type: 'update', id: found.id, patch: { done: true, doneAt: Date.now() } }],
        lines: [{ emoji: found.emoji, title: found.title, to: 'Done' }],
        done: `Ticked off ${found.title}`,
      },
    }
  }

  // Rename.
  const renameAsk = /\brename\s+(.+?)\s+(?:to|as)\s+(.+)$/i.exec(text)
  if (renameAsk) {
    const found = findTask(renameAsk[1], tasks)
    if (!found) return { say: 'I couldn’t find that one on your list.' }
    const title = cleanTitle(renameAsk[2])
    return {
      say: `${found.title} becomes ${title}.`,
      change: {
        ops: [{ type: 'update', id: found.id, patch: { title } }],
        lines: [{ emoji: found.emoji, title: found.title, to: title }],
        done: `Renamed to ${title}`,
      },
    }
  }

  // Remove.
  if (/\b(cancel|remove|delete|drop|scrap|ditch|forget about|get rid of|take off|cross off|not doing|won't do|skip)\b/.test(lower)) {
    const found = findTask(text, tasks)
    if (!found) return { say: 'I couldn’t find that one on your list. Which task?' }
    return {
      say: `${prefix}I’ll take ${found.emoji} ${found.title} off your list${found.repeatOf ? ' (just this one; the others stay)' : ''}.`,
      change: {
        ops: [{ type: 'delete', id: found.id }],
        lines: [{ emoji: found.emoji, title: found.title, from: where(found.day, found.start), to: 'Removed' }],
        done: `Removed ${found.title}`,
      },
    }
  }

  // Move.
  if (/\b(move|push|shift|bump|reschedule|postpone|put off|delay|change|swap|bring forward|pull forward|do .+ (on|at|tomorrow|later))\b/.test(lower) && !/^add\b/.test(lower)) {
    const dayPart = takeDay(text, day)
    const timePart = takeTime(dayPart.rest)
    const shift = shiftMinutes(lower)
    const bulk = /\b(everything|all of it|all my|the rest|what's left|whatever's left|remaining|unfinished|all tasks)\b/.test(lower)
    const toDayAsked = dayPart.day
    if (bulk) {
      const target = toDayAsked ?? addDays(day, 1)
      const open = tasks.filter((t) => !t.repeat && t.day === day && !t.done && !t.fixed && !t.link)
      if (!open.length) return { say: 'There’s nothing left on today to move.' }
      return {
        say: `${prefix}I’ll move ${plural(open.length, 'thing')} to ${dayLabel(target).toLowerCase()}.`,
        change: {
          ops: open.map((t) => ({ type: 'update' as const, id: t.id, patch: { day: target, start: undefined } })),
          lines: open.map((t) => ({ emoji: t.emoji, title: t.title, from: where(t.day, t.start), to: dayLabel(target) })),
          done: `Moved ${plural(open.length, 'thing')} to ${dayLabel(target).toLowerCase()}`,
        },
      }
    }
    const found = findTask(timePart.rest, tasks) ?? findTask(text, tasks)
    if (!found) return { say: 'I couldn’t find that one on your list. Which task should move?' }
    let toDay: DayKey | undefined = toDayAsked ?? found.day ?? day
    let toStart = timePart.start ?? found.start
    if (shift !== undefined) {
      const base = found.start ?? Math.ceil(now / 5) * 5
      toStart = base + shift
      toDay = toDayAsked ?? found.day ?? day
    } else if (!toDayAsked && timePart.start === undefined) {
      if (/\blater\b/.test(lower)) toStart = (found.start ?? now) + 60
      else return { say: `When should ${found.title} move to?` }
    }
    if (toStart !== undefined) toStart = Math.max(0, Math.min(toStart, 24 * 60 - 5))
    if (/\b(inbox|someday|no date|unschedule)\b/.test(lower)) {
      toDay = undefined
      toStart = undefined
    }
    return {
      say: moveReply(found, toDay, toStart, prefix),
      change: {
        ops: [{ type: 'update', id: found.id, patch: { day: toDay, start: toStart } }],
        lines: [{ emoji: found.emoji, title: found.title, from: where(found.day, found.start), to: where(toDay, toStart) }],
        done: `Moved ${found.title} to ${where(toDay, toStart).replace(/^(Today|Tomorrow)/, (m) => m.toLowerCase())}`,
      },
    }
  }

  // Plan a day from a list.
  const parts = splitDay(text)
  const asksPlan = /^(plan|schedule)\b.*\b(day|today|tomorrow)\b|^plan[: ]/i.test(text)
  if (asksPlan && parts.length === 0) {
    return { say: 'Tell me everything that’s on, in any order. I’ll fit it into time.', action: { type: 'plan', text: '' } }
  }
  if (/^(plan|schedule)\s+(my|the)\s+day\.?$/i.test(text)) {
    return { say: 'Tell me everything that’s on, in any order. I’ll fit it into time.', action: { type: 'plan', text: '' } }
  }
  if (parts.length >= 3 || (parts.length >= 2 && (asksPlan || /\b(at|by|then)\b/i.test(text)))) {
    const target = /\btomorrow\b/i.test(text) && asksPlan ? addDays(day, 1) : day
    const plan = planDay(text.replace(/\bplan (my )?(day|tomorrow)( for tomorrow)?:?/i, ''), {
      tasks,
      day: target,
      from: target === day ? Math.max(now, state.settings.dayStart) : state.settings.dayStart,
      dayEnd: state.settings.dayEnd,
    })
    if (plan && plan.items.length) {
      let order = nextOrder(tasks)
      const ops: Op[] = plan.items.map((item) => ({
        type: 'add',
        task: {
          id: newId(),
          title: item.title,
          emoji: item.emoji,
          tag: item.tag,
          minutes: item.minutes,
          day: item.day,
          start: item.start,
          fixed: item.fixed || undefined,
          done: false,
          createdAt: Date.now(),
          order: order++,
        },
      }))
      return {
        say: plan.summary,
        change: {
          ops,
          lines: plan.items.map((item) => ({
            emoji: item.emoji,
            title: item.title,
            to: item.start !== undefined && item.day === target ? `${timeLabel(item.start)}${item.late ? ' (late)' : ''}` : dayLabel(item.day),
          })),
          done: `Planned ${plural(plan.items.length, 'thing')}`,
        },
      }
    }
  }

  // Add.
  const addAsk = /^(?:please\s+)?(?:add|put|schedule|book|create|remind me|i need to|i have to|i've got to|i gotta|need to|don't forget|i should|i must)\b/i.test(text)
  const parsed = parseTask(text, day)
  const hasWhen = parsed.day !== undefined || parsed.start !== undefined || parsed.repeat !== undefined
  if (addAsk || hasWhen) {
    const task = taskFrom(parsed, tasks, parsed.day ?? day)
    if (parsed.repeat) task.repeat = parsed.repeat.days.length ? parsed.repeat : { kind: 'days', days: [new Date().getDay()] }
    const whenText = task.repeat ? `${describeRepeat(task.repeat)}${task.start !== undefined ? ` at ${timeLabel(task.start)}` : ''}` : where(task.day, task.start)
    return {
      say: `${prefix}Added: ${task.emoji} ${task.title}, ${whenText.replace(/^(Today|Tomorrow)/, (m) => m.toLowerCase())}.`,
      change: {
        ops: [{ type: 'add', task }],
        lines: [{ emoji: task.emoji, title: task.title, to: whenText }],
        done: `Added ${task.title}`,
      },
    }
  }

  // Something short that reads like a task.
  if (text.split(/\s+/).length <= 7 && !/\?$/.test(text)) {
    const task = taskFrom(parsed, tasks, day)
    return {
      say: `Want me to add “${task.title}” to today?`,
      change: {
        ops: [{ type: 'add', task }],
        lines: [{ emoji: task.emoji, title: task.title, to: 'Today' }],
        done: `Added ${task.title}`,
      },
    }
  }

  return {
    say: 'I didn’t quite get that one. Try “push gym to tomorrow”, “I lost an hour”, “break the essay into steps” or “what’s left this week?”',
  }
}
