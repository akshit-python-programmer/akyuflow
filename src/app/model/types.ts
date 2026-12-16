import type { ToneName } from '../../ghost/palette'
import type { DayKey } from './dates'

/** How a repeating task repeats. Days count from 0, Sunday. */
export interface Repeat {
  kind: 'daily' | 'weekdays' | 'days'
  days: number[]
}

export interface Task {
  id: string
  title: string
  emoji: string
  /** Without the leading #. */
  tag?: string
  /** How long it should take. */
  minutes: number
  /** The day it is on. No day: it waits in the Inbox. */
  day?: DayKey
  /** When it starts on that day, in minutes after midnight. No start: on the list, not the calendar. */
  start?: number
  /** A fixed event (a meeting, a class): replanning goes around it, never moves it. */
  fixed?: boolean
  done: boolean
  doneAt?: number
  notes?: string
  /** A step of a bigger task. */
  parentId?: string
  /** A repeating task's pattern. A task with one is the pattern itself, never shown in a list. */
  repeat?: Repeat
  /** The pattern this copy was made from. */
  repeatOf?: string
  /** A page parked from a nudge. */
  link?: string
  /** "This is part of the task": time away from Akyu is fine while this one runs. */
  awayOk?: boolean
  createdAt: number
  order: number
}

/** One stretch of focus on a task. */
export interface Session {
  id: string
  taskId?: string
  title: string
  emoji: string
  tag?: string
  start: number
  end: number
}

/** Something Akyu was told to remember. */
export interface Note {
  id: string
  text: string
  createdAt: number
}

export type ThemeMode = 'light' | 'dark' | 'system'

export interface Settings {
  name: string
  theme: ThemeMode
  accent: string
  /** A picture behind the frosted panels, as a data URL. */
  wallpaper: string
  tone: ToneName
  /** Minutes for a focus session on a task with no length. */
  focusMinutes: number
  /** Ask when you come back after this long away during a focus session. 0 turns the nudge off. */
  nudgeAfterSec: number
  reminders: boolean
  sounds: boolean
  notifications: boolean
  /** Answer out loud after you talk. */
  voiceReplies: boolean
  /** Ask the browser to understand speech on this device when it can. */
  privateVoice: boolean
  /** Quiet hours, minutes after midnight. Equal values mean none. */
  quietFrom: number
  quietTo: number
  dayStart: number
  dayEnd: number
  /** Where the ghost sits: a side and a height (0 to 1). */
  ghostSide: 'left' | 'right'
  ghostY: number
  onboarded: boolean
}

export type FocusPhase = 'focus' | 'paused' | 'timeup' | 'break' | 'breakover'

/** The running timer. */
export interface Focus {
  taskId?: string
  title: string
  emoji: string
  tag?: string
  /** The length asked for, plus any "10 more minutes". */
  plannedSec: number
  /** Seconds already run before the current stretch. */
  banked: number
  /** When the current stretch started; none while paused, on a break or at time's up. */
  runningSince?: number
  phase: FocusPhase
  breakEndsAt?: number
  breakSec?: number
  /** True when the break was taken on its own, with no task waiting. */
  breakOnly?: boolean
}

export interface State {
  version: 1
  tasks: Task[]
  sessions: Session[]
  notes: Note[]
  settings: Settings
  focus: Focus | null
  /** For each repeating task, the days a copy was already made (kept even if the copy was deleted). */
  made: Record<string, DayKey[]>
  /** Reminders answered, as "day:taskId". */
  reminded: Record<string, number>
  /** Nudges are quiet until this moment. */
  snoozeUntil: number
  /** The ghost is hidden until this moment. */
  hiddenUntil: number
  /** The last day the app was open, to roll unfinished tasks forward once a day. */
  lastDay: DayKey
}
