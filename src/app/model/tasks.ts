/**
 * Making tasks, and the daily housekeeping the planner does by itself:
 * unfinished work rolls over to today (nothing turns red), and each repeating
 * task puts a copy on its days.
 */

import { addDays, today, type DayKey } from './dates'
import { guessEmoji, guessMinutes, repeatsOn, type ParsedTask } from './parse'
import { getState, newId, nextOrder, setState } from './store'
import type { State, Task } from './types'

/** A new task from a quick-add parse. Without a day it goes where `fallbackDay` says (undefined: Inbox). */
export function taskFrom(parsed: ParsedTask, tasks: readonly Task[], fallbackDay?: DayKey): Task {
  return {
    id: newId(),
    title: parsed.title,
    emoji: parsed.emoji,
    tag: parsed.tag,
    minutes: Math.max(5, Math.min(parsed.minutes ?? guessMinutes(parsed.title), 12 * 60)),
    day: parsed.day ?? fallbackDay,
    start: parsed.start,
    fixed: parsed.fixed || undefined,
    done: false,
    createdAt: Date.now(),
    order: nextOrder(tasks),
  }
}

export function blankTask(title: string, tasks: readonly Task[], patch: Partial<Task> = {}): Task {
  return {
    id: newId(),
    title,
    emoji: guessEmoji(title),
    minutes: guessMinutes(title),
    done: false,
    createdAt: Date.now(),
    order: nextOrder(tasks),
    ...patch,
  }
}

/** How far ahead repeating tasks get their copies. */
const REPEAT_AHEAD = 13

/** Puts each repeating task's copies on its days, up to two weeks ahead. */
export function materializeRepeats(state: State, from: DayKey = today()): State {
  let tasks = state.tasks
  let made = state.made
  let order = nextOrder(tasks)
  let changed = false
  for (const pattern of tasks.filter((t) => t.repeat)) {
    const start = pattern.day && pattern.day > from ? pattern.day : from
    const seen = new Set(made[pattern.id] ?? [])
    const fresh: Task[] = []
    for (let i = 0; i <= REPEAT_AHEAD; i++) {
      const day = addDays(start, i)
      if (seen.has(day) || !repeatsOn(pattern.repeat!, day)) continue
      seen.add(day)
      fresh.push({
        ...pattern,
        id: newId(),
        repeat: undefined,
        repeatOf: pattern.id,
        day,
        done: false,
        doneAt: undefined,
        createdAt: Date.now(),
        order: order++,
      })
    }
    if (fresh.length) {
      changed = true
      tasks = [...tasks, ...fresh]
      // Keep the list of days short: older days can never come round again.
      made = { ...made, [pattern.id]: [...seen].filter((d) => d >= addDays(from, -1)).sort() }
    }
  }
  return changed ? { ...state, tasks, made } : state
}

/** Unfinished work from earlier days moves to today, off the calendar. Past events stay where they were. */
export function rollOver(state: State, day: DayKey = today()): State {
  let changed = false
  const tasks = state.tasks.map((t) => {
    if (t.repeat || t.done || !t.day || t.day >= day || t.fixed) return t
    // A missed copy of a repeating task is not carried: the next copy is already on its day.
    if (t.repeatOf) return t
    changed = true
    return { ...t, day, start: undefined }
  })
  return changed ? { ...state, tasks } : state
}

/** The daily housekeeping, run when the app opens and whenever the day changes. */
export function housekeeping() {
  const day = today()
  setState((now) => {
    let next = rollOver(now, day)
    next = materializeRepeats(next, day)
    // Forget answered reminders from before yesterday.
    const reminded = Object.fromEntries(Object.entries(next.reminded).filter(([key]) => key.slice(0, 10) >= addDays(day, -1)))
    return { ...next, reminded, lastDay: day }
  })
}

/** Makes a repeating task from a parse: the pattern, then its copies. */
export function addRepeating(parsed: ParsedTask, fallbackDay: DayKey): State {
  const state = getState()
  const pattern: Task = {
    ...taskFrom(parsed, state.tasks, parsed.day ?? fallbackDay),
    repeat: parsed.repeat!.kind === 'days' && !parsed.repeat!.days.length
      ? { kind: 'days', days: [new Date().getDay()] }
      : parsed.repeat,
  }
  return materializeRepeats({ ...state, tasks: [...state.tasks, pattern] }, today())
}

// ---------- steps ----------

const STEP_TEMPLATES: ReadonlyArray<readonly [RegExp, ReadonlyArray<readonly [string, string, number]>]> = [
  [
    /\b(essay|paper|thesis|article|blog|report|proposal|dissertation|write.?up)\b/i,
    [
      ['🎯', 'Pick the question or the point', 1],
      ['🔎', 'Gather three sources or notes', 2],
      ['🧱', 'Outline three main points', 2],
      ['✍️', 'Draft the intro', 2],
      ['📝', 'Write the main points', 5],
      ['🏁', 'Write the ending', 2],
      ['👀', 'Read it through once', 1],
    ],
  ],
  [
    /\b(slides?|deck|presentation|talk|pitch)\b/i,
    [
      ['🎯', 'Decide the one message', 1],
      ['🧱', 'Outline the slides', 2],
      ['🖼️', 'Make the slides', 4],
      ['🎨', 'Add pictures and charts', 2],
      ['🎤', 'Rehearse it once', 2],
    ],
  ],
  [
    /\b(study|revise|revision|exam|test|quiz|homework|chapter|course)\b/i,
    [
      ['📂', 'Gather notes and materials', 1],
      ['👀', 'Skim the chapter', 2],
      ['🃏', 'Make flashcards for key ideas', 3],
      ['✏️', 'Do practice questions', 4],
      ['🔁', 'Go over what you got wrong', 2],
    ],
  ],
  [
    /\b(clean|tidy|declutter|room|kitchen|house|flat|apartment)\b/i,
    [
      ['🧺', 'Clear the surfaces', 2],
      ['📦', 'Put things back where they live', 2],
      ['🧽', 'Wipe everything down', 2],
      ['🧹', 'Vacuum or sweep', 2],
      ['🗑️', 'Take out the rubbish', 1],
    ],
  ],
  [
    /\b(e-?mails?|inbox)\b/i,
    [
      ['🗃️', 'Archive the obvious ones', 1],
      ['⚡', 'Reply to the quick ones', 2],
      ['🚩', 'Flag the slow ones', 1],
      ['✍️', 'Write the hardest reply', 3],
    ],
  ],
  [
    /\b(groceries|grocery|shopping|food shop)\b/i,
    [
      ['📋', 'Write the list', 1],
      ['🧊', 'Check the fridge and cupboards', 1],
      ['🛒', 'Do the shop', 4],
      ['📦', 'Put it all away', 1],
    ],
  ],
  [
    /\b(code|bug|feature|fix|deploy|refactor|app|website|script)\b/i,
    [
      ['🔁', 'Reproduce it or write down the goal', 2],
      ['🔎', 'Find where it lives in the code', 2],
      ['🛠️', 'Make the change', 4],
      ['🧪', 'Test it', 2],
      ['📤', 'Commit and push', 1],
    ],
  ],
  [
    /\b(apply|application|cv|resume|cover letter|job)\b/i,
    [
      ['🔎', 'Read the role closely', 1],
      ['📄', 'Update the CV', 3],
      ['✍️', 'Write the cover letter', 3],
      ['👀', 'Check it once', 1],
      ['📤', 'Send it', 1],
    ],
  ],
  [
    /\b(trip|travel|pack|packing|holiday|flight)\b/i,
    [
      ['📋', 'Make a packing list', 1],
      ['👕', 'Pack clothes', 2],
      ['🔌', 'Pack chargers and documents', 1],
      ['🎫', 'Check tickets and times', 1],
    ],
  ],
  [
    /\b(cook|dinner|meal|bake|recipe)\b/i,
    [
      ['📖', 'Pick the recipe', 1],
      ['🥕', 'Get the ingredients out', 1],
      ['🔪', 'Prep and chop', 2],
      ['🍳', 'Cook', 4],
      ['🧽', 'Quick tidy up', 1],
    ],
  ],
]

const GENERIC_STEPS: ReadonlyArray<readonly [string, string, number]> = [
  ['📂', 'Get everything you need in front of you', 1],
  ['👣', 'Do the smallest first part', 2],
  ['🛠️', 'Do the main part', 4],
  ['✅', 'Finish up and check it', 2],
]

/** Small steps for a big task, each with an icon and a time that add up to its length. */
export function stepsFor(title: string, minutes: number): Array<{ emoji: string; title: string; minutes: number }> {
  const template = STEP_TEMPLATES.find(([pattern]) => pattern.test(title))?.[1] ?? GENERIC_STEPS
  const weights = template.reduce((sum, [, , w]) => sum + w, 0)
  const total = Math.max(minutes, template.length * 5)
  return template.map(([emoji, step, weight]) => ({
    emoji,
    title: step,
    minutes: Math.max(5, Math.round(((total * weight) / weights) / 5) * 5),
  }))
}

export function stepTasks(parent: Task, tasks: readonly Task[]): Task[] {
  let order = nextOrder(tasks)
  return stepsFor(parent.title, parent.minutes).map((step) => ({
    id: newId(),
    title: step.title,
    emoji: step.emoji,
    tag: parent.tag,
    minutes: step.minutes,
    day: parent.day,
    parentId: parent.id,
    done: false,
    createdAt: Date.now(),
    order: order++,
  }))
}
