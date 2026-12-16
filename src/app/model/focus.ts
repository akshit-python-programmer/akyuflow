/**
 * The focus timer, breaks, reminders and the drift nudge.
 *
 * Start a task and the ghost becomes its timer. When time's up it asks: Done,
 * 10 more minutes, or Move on. Breaks pause the task and hand back the minutes
 * you had left. Five minutes before anything with a time on today's calendar,
 * it says what's next. And during a focus session, if you leave Akyu's tab
 * for a while, it asks kindly when you come back (or, if the ghost is floating
 * in its own window, while you are still away).
 */

import { dayKey, minutesOf, nowMinutes, spellSeconds, today } from './dates'
import { getState, newId, setState, showToast, taskById, updateTask } from './store'
import { chime, isQuiet, notify } from './signals'
import type { Focus, Session, State, Task } from './types'
import { dismiss, getUi, react, say, setUi } from './ui'

export function elapsedSec(focus: Focus, now = Date.now()): number {
  return focus.banked + (focus.runningSince ? (now - focus.runningSince) / 1000 : 0)
}

export function remainingSec(focus: Focus, now = Date.now()): number {
  return focus.plannedSec - elapsedSec(focus, now)
}

/** How full the ghost is: the share of the session still left. */
export function fillLevel(focus: Focus | null, now = Date.now()): number {
  if (!focus) return 1
  if (focus.phase === 'break' || focus.phase === 'breakover') return 0.55
  if (focus.phase === 'timeup') return 0.02
  return Math.max(0.02, Math.min(1, remainingSec(focus, now) / Math.max(1, focus.plannedSec)))
}

/** Adds the stretch that just ended to the focus log. Stretches under half a minute are not kept. */
function logStretch(state: State, focus: Focus, now: number): State {
  if (!focus.runningSince) return state
  const start = focus.runningSince
  if (now - start < 30_000) return state
  const sessions = [...state.sessions]
  const last = sessions[sessions.length - 1]
  // A pause of under two minutes on the same task joins the stretches into one.
  if (last && last.taskId === focus.taskId && last.title === focus.title && start - last.end < 120_000) {
    sessions[sessions.length - 1] = { ...last, end: now }
  } else {
    const session: Session = {
      id: newId('s'),
      taskId: focus.taskId,
      title: focus.title,
      emoji: focus.emoji,
      tag: focus.tag,
      start,
      end: now,
    }
    sessions.push(session)
  }
  return { ...state, sessions }
}

/** Stops the clock where it is, logging the stretch. */
function bank(state: State, now: number): State {
  const focus = state.focus
  if (!focus || !focus.runningSince) return state
  const logged = logStretch(state, focus, now)
  return {
    ...logged,
    focus: { ...focus, banked: elapsedSec(focus, now), runningSince: undefined },
  }
}

/** Minutes already focused on a task today. */
export function focusedToday(state: State, taskId: string): number {
  const day = today()
  return state.sessions
    .filter((s) => s.taskId === taskId && dayKey(new Date(s.start)) === day)
    .reduce((sum, s) => sum + (s.end - s.start) / 60_000, 0)
}

export function startFocus(options: { taskId?: string; title?: string; minutes?: number } = {}) {
  const now = Date.now()
  const state = getState()
  const task = taskById(options.taskId)
  const settings = state.settings
  let minutes = options.minutes ?? task?.minutes ?? settings.focusMinutes
  // A task part done gets the time it has left, never less than five minutes.
  if (task && options.minutes === undefined) minutes = Math.max(5, Math.round(task.minutes - focusedToday(state, task.id)))
  const focus: Focus = {
    taskId: task?.id,
    title: task?.title ?? options.title ?? 'Focus',
    emoji: task?.emoji ?? '⏳',
    tag: task?.tag,
    plannedSec: Math.round(minutes * 60),
    banked: 0,
    runningSince: now,
    phase: 'focus',
  }
  setState((s) => ({ ...bank(s, now), focus }))
  dismiss()
  drift.nudged = false
  react('land')
}

export function pauseFocus() {
  const now = Date.now()
  setState((s) => {
    if (s.focus?.phase !== 'focus') return s
    const banked = bank(s, now)
    return { ...banked, focus: { ...banked.focus!, phase: 'paused' } }
  })
}

export function resumeFocus() {
  setState((s) => {
    if (!s.focus || (s.focus.phase !== 'paused' && s.focus.phase !== 'breakover')) return s
    return { ...s, focus: { ...s.focus, phase: 'focus', runningSince: Date.now(), breakEndsAt: undefined } }
  })
  drift.nudged = false
}

export function togglePause() {
  const focus = getState().focus
  if (!focus) return
  if (focus.phase === 'focus') pauseFocus()
  else if (focus.phase === 'paused' || focus.phase === 'breakover') resumeFocus()
}

/** "10 more minutes". */
export function addMinutes(minutes: number) {
  setState((s) => {
    if (!s.focus) return s
    const focus = s.focus
    const left = Math.max(0, remainingSec(focus))
    return {
      ...s,
      focus: {
        ...focus,
        // From time's up, the extra minutes start now.
        plannedSec: elapsedSec(focus) + left + minutes * 60,
        phase: focus.phase === 'paused' ? 'paused' : 'focus',
        runningSince: focus.phase === 'paused' ? undefined : (focus.runningSince ?? Date.now()),
      },
    }
  })
  drift.nudged = false
}

/** The next unfinished thing on today's list, after the one just finished. */
export function nextUp(state: State, afterId?: string): Task | undefined {
  const day = today()
  const now = nowMinutes()
  const open = state.tasks.filter((t) => !t.repeat && t.day === day && !t.done && t.id !== afterId && !t.link)
  const after = afterId ? taskById(afterId) : undefined
  // A step's next sibling comes first.
  if (after?.parentId) {
    const sibling = open.filter((t) => t.parentId === after.parentId).sort((a, b) => a.order - b.order)[0]
    if (sibling) return sibling
  }
  const timed = open.filter((t) => t.start !== undefined && t.start + t.minutes > now && !t.fixed).sort((a, b) => a.start! - b.start!)
  const untimed = open.filter((t) => t.start === undefined && !open.some((p) => p.parentId === t.id)).sort((a, b) => a.order - b.order)
  return timed[0] ?? untimed[0]
}

/** Done (true) or Move on (false): ends the session. */
export function finishFocus(done: boolean) {
  const now = Date.now()
  const before = getState()
  const focus = before.focus
  if (!focus) return
  setState((s) => {
    let next = bank(s, now)
    if (done && focus.taskId) {
      next = { ...next, tasks: updateTask(next.tasks, focus.taskId, { done: true, doneAt: now }) }
      next = completeParentIfAllStepsDone(next, focus.taskId)
    }
    return { ...next, focus: null }
  })
  const upcoming = nextUp(getState(), focus.taskId)
  if (done) {
    react('celebrateBig')
    chime(before.settings, 'happy')
    say({ kind: 'say', text: 'Nice. That’s one done.', happy: true }, 2400)
  } else {
    say({ kind: 'say', text: 'Okay. It stays on your list for later.' }, 2400)
  }
  if (upcoming) {
    window.setTimeout(() => {
      if (getUi().bubble && getUi().bubble?.kind !== 'say') return
      say({ kind: 'upnext', taskId: upcoming.id, title: upcoming.title, emoji: upcoming.emoji })
    }, 2600)
  }
}

export function stopFocus() {
  const now = Date.now()
  setState((s) => ({ ...bank(s, now), focus: null }))
}

/** Marks a step's parent done once every step is done. */
export function completeParentIfAllStepsDone(state: State, taskId: string): State {
  const task = state.tasks.find((t) => t.id === taskId)
  if (!task?.parentId) return state
  const steps = state.tasks.filter((t) => t.parentId === task.parentId)
  if (!steps.every((t) => t.done)) return state
  return { ...state, tasks: updateTask(state.tasks, task.parentId, { done: true, doneAt: Date.now() }) }
}

/** A break of 5, 10 or 15 minutes. With a task running, it waits with the minutes it had left. */
export function startBreak(minutes: number) {
  const now = Date.now()
  setState((s) => {
    const banked = bank(s, now)
    const focus: Focus = banked.focus
      ? { ...banked.focus, phase: 'break', breakEndsAt: now + minutes * 60_000, breakSec: minutes * 60 }
      : {
          title: 'Break',
          emoji: '☕',
          plannedSec: 0,
          banked: 0,
          phase: 'break',
          breakEndsAt: now + minutes * 60_000,
          breakSec: minutes * 60,
          breakOnly: true,
        }
    return { ...banked, focus }
  })
  dismiss()
  say({ kind: 'say', text: `Break time. I’ll nap for ${minutes} minutes.` }, 2600)
}

/** Back from a break early, or after "Break's over". */
export function endBreak() {
  const focus = getState().focus
  if (!focus) return
  if (focus.breakOnly) {
    setState((s) => ({ ...s, focus: null }))
    return
  }
  resumeFocus()
}

// ---------- the engine: runs once a second from the app ----------

const drift = {
  hiddenSince: 0,
  nudged: false,
}

function canInterrupt(state: State): boolean {
  return !isQuiet(state.settings)
}

/** Called once a second (and when the tab comes back). Moves the timer along and decides what to say. */
export function tick(now = Date.now()) {
  const state = getState()
  const focus = state.focus
  const settings = state.settings

  if (focus?.phase === 'focus' && remainingSec(focus, now) <= 0) {
    setState((s) => {
      const banked = bank(s, now)
      return { ...banked, focus: { ...banked.focus!, phase: 'timeup' } }
    })
    chime(settings)
    notify(settings, 'Time’s up', `${focus.title}: how did it go?`)
    return
  }

  if (focus?.phase === 'break' && focus.breakEndsAt && now >= focus.breakEndsAt) {
    if (focus.breakOnly) {
      setState((s) => ({ ...s, focus: null }))
      say({ kind: 'say', text: 'Break’s over. Welcome back.' })
    } else {
      setState((s) => ({ ...s, focus: { ...s.focus!, phase: 'breakover', breakEndsAt: undefined } }))
    }
    chime(settings)
    notify(settings, 'Break’s over', focus.breakOnly ? 'Welcome back.' : `Back to ${focus.title}?`)
    return
  }

  // While away with the ghost floating on top, it asks without waiting for you to come back.
  if (document.hidden && getUi().pipOpen) checkDrift(now)

  checkReminders(state, now)
}

function checkReminders(state: State, now: number) {
  const settings = state.settings
  if (!settings.reminders || !canInterrupt(state)) return
  const bubble = getUi().bubble
  if (bubble && bubble.kind !== 'say' && bubble.kind !== 'upnext') return
  if (state.focus?.phase === 'timeup' || state.focus?.phase === 'breakover') return
  const day = today()
  const minute = minutesOf(now)
  for (const task of state.tasks) {
    if (task.repeat || task.done || task.day !== day || task.start === undefined) continue
    if (state.focus?.taskId === task.id) continue
    const lead = task.start - minute
    if (lead > 5 || lead < -1) continue
    const key = `${day}:${task.id}`
    const until = state.reminded[key]
    if (until !== undefined && until > now) continue
    // Mark it asked, so a missed answer does not ask again every second.
    setState((s) => ({ ...s, reminded: { ...s.reminded, [key]: Number.MAX_SAFE_INTEGER } }))
    say({ kind: 'reminder', taskId: task.id, title: task.title, emoji: task.emoji, start: task.start })
    chime(settings)
    notify(settings, lead <= 0 ? `${task.title} is now` : `${task.title} in ${lead} min`, 'Start, snooze or skip in Akyu.')
    return
  }
}

export function answerReminder(taskId: string, answer: 'start' | 'snooze' | 'skip') {
  const key = `${today()}:${taskId}`
  const until = answer === 'snooze' ? Date.now() + 5 * 60_000 : Number.MAX_SAFE_INTEGER
  setState((s) => ({ ...s, reminded: { ...s.reminded, [key]: until } }))
  dismiss()
  if (answer === 'start') startFocus({ taskId })
  if (answer === 'snooze') showToast('I’ll remind you again in 5 minutes.')
}

function checkDrift(now: number) {
  const state = getState()
  const focus = state.focus
  if (!drift.hiddenSince || drift.nudged || focus?.phase !== 'focus') return
  const settings = state.settings
  if (!settings.nudgeAfterSec || now < state.snoozeUntil || !canInterrupt(state)) return
  if (taskById(focus.taskId)?.awayOk) return
  const away = (now - drift.hiddenSince) / 1000
  if (away < settings.nudgeAfterSec) return
  drift.nudged = true
  say({ kind: 'nudge', awaySec: away, taskTitle: focus.title })
  react('nudge2')
  notify(settings, `Still with ${focus.title}?`, `You’ve been away for ${spellSeconds(away)}. No guilt.`)
}

/** Watches Akyu's tab being left and coming back. Returns a function that stops watching. */
export function watchDrift(): () => void {
  const onChange = () => {
    const now = Date.now()
    if (document.hidden) {
      drift.hiddenSince = getState().focus?.phase === 'focus' ? now : 0
      drift.nudged = false
      return
    }
    // Coming back: ask now if it has been long enough. A nudge already asked in the
    // floating window stays open, so the same question waits here too.
    if (drift.hiddenSince) {
      checkDrift(now)
      drift.hiddenSince = 0
    }
    tick(now)
  }
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}

export type NudgeAnswer = 'back' | 'part' | 'break' | 'notnow'

export function answerNudge(answer: NudgeAnswer) {
  const focus = getState().focus
  dismiss()
  if (answer === 'back') {
    say({ kind: 'say', text: focus ? `Okay. Back to ${focus.title}.` : 'Okay.' }, 2400)
  } else if (answer === 'part') {
    if (focus?.taskId) setState((s) => ({ ...s, tasks: updateTask(s.tasks, focus.taskId!, { awayOk: true }) }))
    say({ kind: 'say', text: 'Got it. I won’t ask about time away while you work on this.' }, 3200)
  } else if (answer === 'break') {
    startBreak(5)
  } else {
    setState((s) => ({ ...s, snoozeUntil: Date.now() + 15 * 60_000 }))
    say({ kind: 'say', text: 'Okay. I’ll stay quiet for 15 minutes.' }, 2400)
  }
}

/** Hides the ghost for an hour. */
export function hideForAnHour() {
  setState((s) => ({ ...s, hiddenUntil: Date.now() + 60 * 60_000 }))
  dismiss()
  setUi({ panel: getUi().panel === 'talk' ? null : getUi().panel })
  showToast('Akyu is hidden for an hour. Show it from the menu any time.')
}

export function showGhost() {
  setState((s) => ({ ...s, hiddenUntil: 0 }))
}

export function snoozeNudges(minutes: number) {
  setState((s) => ({ ...s, snoozeUntil: Date.now() + minutes * 60_000 }))
  showToast(`No nudges for ${minutes} minutes.`)
}
