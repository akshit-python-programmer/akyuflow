/**
 * Everything the web app keeps, in one object saved to this browser.
 *
 * Changes go through `commit`, which saves a copy of the tasks, sessions and
 * notes first, so one Undo takes a whole change back (the way the Windows app
 * does it: one change, one Undo). The timer and the settings are not undone.
 */

import { useSyncExternalStore } from 'react'
import { addDays, today, type DayKey } from './dates'
import type { Note, Session, Settings, State, Task } from './types'

const KEY = 'akyu.web.v1'

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  theme: 'light',
  accent: '#5fe3c0',
  wallpaper: '',
  tone: 'mint',
  focusMinutes: 25,
  nudgeAfterSec: 60,
  reminders: true,
  sounds: true,
  notifications: false,
  voiceReplies: true,
  privateVoice: false,
  quietFrom: 0,
  quietTo: 0,
  dayStart: 8 * 60,
  dayEnd: 22 * 60,
  ghostSide: 'right',
  ghostY: 0.78,
  onboarded: false,
}

function fresh(): State {
  return {
    version: 1,
    tasks: [],
    sessions: [],
    notes: [],
    settings: { ...DEFAULT_SETTINGS },
    focus: null,
    made: {},
    reminded: {},
    snoozeUntil: 0,
    hiddenUntil: 0,
    lastDay: today(),
  }
}

/** Reads a saved state, keeping anything readable and filling in what is missing. */
export function revive(raw: unknown): State {
  const base = fresh()
  if (!raw || typeof raw !== 'object') return base
  const saved = raw as Partial<State>
  return {
    ...base,
    ...saved,
    version: 1,
    tasks: Array.isArray(saved.tasks) ? saved.tasks.filter(validTask) : [],
    sessions: Array.isArray(saved.sessions) ? saved.sessions.filter(validSession) : [],
    notes: Array.isArray(saved.notes) ? saved.notes.filter((n) => n && typeof n.text === 'string') : [],
    settings: { ...DEFAULT_SETTINGS, ...(saved.settings ?? {}) },
    made: saved.made && typeof saved.made === 'object' ? saved.made : {},
    reminded: saved.reminded && typeof saved.reminded === 'object' ? saved.reminded : {},
  }
}

function validTask(t: unknown): t is Task {
  const task = t as Task
  return !!task && typeof task.id === 'string' && typeof task.title === 'string' && typeof task.minutes === 'number'
}

function validSession(s: unknown): s is Session {
  const session = s as Session
  return !!session && typeof session.start === 'number' && typeof session.end === 'number'
}

function load(): State {
  try {
    const text = localStorage.getItem(KEY)
    return text ? revive(JSON.parse(text)) : fresh()
  } catch {
    return fresh()
  }
}

let state: State = load()
const listeners = new Set<() => void>()
let saveTimer = 0

function save() {
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(saveNow, 150)
}

export function saveNow() {
  window.clearTimeout(saveTimer)
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Storage is full (a large wallpaper, usually). Try once more without the picture.
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...state, settings: { ...state.settings, wallpaper: '' } }))
    } catch {
      /* nothing more to do: the session keeps working in memory */
    }
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', saveNow)
  // Another tab of Akyu changed something: take its copy.
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY || !event.newValue) return
    try {
      state = revive(JSON.parse(event.newValue))
      emit()
    } catch {
      /* ignore a half-written value */
    }
  })
}

function emit() {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getState(): State {
  return state
}

/** The whole state; components work out what they need with useMemo. */
export function useAppState(): State {
  return useSyncExternalStore(subscribe, getState)
}

/** Replaces the state without an undo step (timer ticks, settings, housekeeping). */
export function setState(next: State | ((now: State) => State)) {
  state = typeof next === 'function' ? next(state) : next
  save()
  emit()
}

// ---------- undo ----------

interface Snapshot {
  label: string
  tasks: Task[]
  sessions: Session[]
  notes: Note[]
}

const undoStack: Snapshot[] = []

/** The bar at the bottom that says what just changed, with Undo. */
export interface Toast {
  text: string
  undoable: boolean
  n: number
}

let toast: Toast | null = null
let toastTimer = 0
let toastCount = 0
const toastListeners = new Set<() => void>()

function setToast(next: Toast | null) {
  toast = next
  for (const listener of toastListeners) listener()
}

export function useToast(): Toast | null {
  return useSyncExternalStore(
    (listener) => {
      toastListeners.add(listener)
      return () => toastListeners.delete(listener)
    },
    () => toast,
  )
}

export function showToast(text: string, undoable = false, ms = 6000) {
  window.clearTimeout(toastTimer)
  setToast({ text, undoable, n: ++toastCount })
  toastTimer = window.setTimeout(() => setToast(null), ms)
}

export function hideToast() {
  window.clearTimeout(toastTimer)
  setToast(null)
}

/**
 * Makes a change that one Undo can take back. `label` is what the bar says
 * ("Moved Gym to tomorrow"); pass `quiet` to skip the bar.
 */
export function commit(label: string, change: (now: State) => State, options: { quiet?: boolean } = {}) {
  undoStack.push({ label, tasks: state.tasks, sessions: state.sessions, notes: state.notes })
  if (undoStack.length > 30) undoStack.shift()
  setState(change)
  if (!options.quiet) showToast(label, true)
}

export function canUndo(): boolean {
  return undoStack.length > 0
}

export function undo(): boolean {
  const last = undoStack.pop()
  if (!last) {
    showToast('Nothing to undo.')
    return false
  }
  setState((now) => ({ ...now, tasks: last.tasks, sessions: last.sessions, notes: last.notes }))
  showToast(`Undone: ${last.label}`)
  return true
}

// ---------- small helpers ----------

let idCount = 0
export function newId(prefix = 't'): string {
  idCount = (idCount + 1) % 1000
  return `${prefix}${Date.now().toString(36)}${idCount.toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

export function nextOrder(tasks: readonly Task[]): number {
  return tasks.reduce((most, t) => Math.max(most, t.order), 0) + 1
}

export function updateTask(tasks: readonly Task[], id: string, patch: Partial<Task>): Task[] {
  return tasks.map((t) => (t.id === id ? { ...t, ...patch } : t))
}

/** Removes a task with its steps. */
export function removeTask(tasks: readonly Task[], id: string): Task[] {
  return tasks.filter((t) => t.id !== id && t.parentId !== id)
}

export function taskById(id: string | undefined): Task | undefined {
  return id ? state.tasks.find((t) => t.id === id) : undefined
}

/** Tasks that show in lists: not repeating patterns. */
export function visible(tasks: readonly Task[]): Task[] {
  return tasks.filter((t) => !t.repeat)
}

export function tasksOn(tasks: readonly Task[], day: DayKey): Task[] {
  return tasks.filter((t) => !t.repeat && t.day === day)
}

/** Sorts a day's list: scheduled ones by time, then the rest in the order they were added. */
export function byDayOrder(a: Task, b: Task): number {
  if (a.start !== undefined && b.start !== undefined) return a.start - b.start || a.order - b.order
  if (a.start !== undefined) return -1
  if (b.start !== undefined) return 1
  return a.order - b.order
}

/** Wipes everything this browser keeps for Akyu. */
export function eraseEverything() {
  undoStack.length = 0
  state = fresh()
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* already gone */
  }
  emit()
}

/** Replaces everything with an exported copy. */
export function importState(raw: unknown) {
  undoStack.length = 0
  state = revive(raw)
  saveNow()
  emit()
}

export function tomorrow(): DayKey {
  return addDays(today(), 1)
}
