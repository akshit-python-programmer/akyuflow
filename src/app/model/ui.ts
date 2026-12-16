/**
 * What is on screen right now and is not worth saving: the open view and
 * panel, what the ghost is saying, and whether it is listening, thinking or
 * talking.
 */

import { useSyncExternalStore } from 'react'

export type View = 'today' | 'inbox' | 'week' | 'tags' | 'recap' | 'settings'
export type Panel = 'talk' | 'write' | 'plan' | 'search' | 'help' | 'edit' | null

export type Bubble =
  | { kind: 'reminder'; taskId: string; title: string; emoji: string; start: number }
  | { kind: 'nudge'; awaySec: number; taskTitle: string }
  | { kind: 'say'; text: string; happy?: boolean }
  | { kind: 'upnext'; taskId: string; title: string; emoji: string }

export type Reaction = 'celebrateBig' | 'celebrateMedium' | 'celebrateSmall' | 'aww' | 'land' | 'nudge2'

export interface WriteSeed {
  text: string
  /** The field the words came from, to put them back. */
  target?: HTMLInputElement | HTMLTextAreaElement
  range?: [number, number]
}

export interface UiState {
  view: View
  panel: Panel
  editId?: string
  /** A new task's day, when the editor opens for a new task. */
  selectedId?: string
  bubble: Bubble | null
  reaction: { name: Reaction; n: number } | null
  listening: boolean
  thinking: boolean
  speaking: boolean
  /** How loud the voice is right now, 0 to 1, for the ghost's mouth. */
  voice: number
  writeSeed?: WriteSeed
  planSeed?: string
  talkSeed?: string
  pipOpen: boolean
  /** The week view's first day, so it stays put across renders. */
  weekOffset: number
  recapDay?: string
}

let ui: UiState = {
  view: 'today',
  panel: null,
  bubble: null,
  reaction: null,
  listening: false,
  thinking: false,
  speaking: false,
  voice: 0,
  pipOpen: false,
  weekOffset: 0,
}

const listeners = new Set<() => void>()
let reactionCount = 0
let bubbleTimer = 0

export function getUi(): UiState {
  return ui
}

export function setUi(patch: Partial<UiState> | ((now: UiState) => Partial<UiState>)) {
  ui = { ...ui, ...(typeof patch === 'function' ? patch(ui) : patch) }
  for (const listener of listeners) listener()
}

export function useUi(): UiState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getUi,
  )
}

export function openPanel(panel: Panel, extra: Partial<UiState> = {}) {
  setUi({ panel, ...extra })
}

export function closePanel() {
  setUi({ panel: null, editId: undefined, writeSeed: undefined, planSeed: undefined, talkSeed: undefined })
}

export function go(view: View) {
  setUi({ view, panel: ui.panel === 'search' || ui.panel === 'help' ? null : ui.panel })
}

/** The ghost plays a one-off animation (a celebration, a wave). */
export function react(name: Reaction) {
  setUi({ reaction: { name, n: ++reactionCount } })
}

/** The ghost says something. A plain line goes away by itself; "up next" waits a little longer, then steps aside. */
export function say(bubble: Bubble, ms = 4500) {
  window.clearTimeout(bubbleTimer)
  setUi({ bubble })
  if (bubble.kind === 'say') bubbleTimer = window.setTimeout(() => dismiss(bubble), ms)
  if (bubble.kind === 'upnext') bubbleTimer = window.setTimeout(() => dismiss(bubble), 45_000)
}

/** Closes a bubble, if it is still the one showing. */
export function dismiss(bubble?: Bubble | null) {
  if (bubble && ui.bubble !== bubble) return
  window.clearTimeout(bubbleTimer)
  setUi({ bubble: null })
}
