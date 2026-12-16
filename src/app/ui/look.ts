/**
 * What the ghost looks like right now, worked out from the timer and what it
 * is doing: listening, thinking, talking, celebrating, napping, waving.
 */

import { useEffect, useState } from 'react'
import type { AnimationName } from '../../ghost/anims'
import type { Mood } from '../../ghost/sprite'
import { clock } from '../model/dates'
import { fillLevel, remainingSec } from '../model/focus'
import type { State } from '../model/types'
import type { UiState } from '../model/ui'

/** Re-renders every `ms` while `active`. Returns the current time. */
export function useNow(ms = 1000, active = true): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const timer = window.setInterval(() => setNow(Date.now()), ms)
    return () => window.clearInterval(timer)
  }, [ms, active])
  return now
}

export interface GhostLook {
  anim: AnimationName
  then?: AnimationName
  playKey: number
  mood: Mood
  level: number
  /** The line above the ghost: the task and its time. */
  label?: string
  time?: string
  /** Something is waiting for an answer. */
  asking: boolean
}

export function ghostLook(state: State, ui: UiState, now: number, pulse: number): GhostLook {
  const focus = state.focus
  const level = fillLevel(focus, now)
  let base: AnimationName = 'idle'
  let mood: Mood = 'idle'
  let label: string | undefined
  let time: string | undefined

  if (focus) {
    label = focus.title
    if (focus.phase === 'focus') {
      base = 'focused'
      time = clock(remainingSec(focus, now))
    } else if (focus.phase === 'paused') {
      base = 'idle'
      time = clock(remainingSec(focus, now))
      label = `${focus.title} · paused`
    } else if (focus.phase === 'timeup') {
      base = 'idle'
      time = '0:00'
    } else if (focus.phase === 'break') {
      base = 'sleeping'
      mood = 'rest'
      label = 'Break'
      time = clock(((focus.breakEndsAt ?? now) - now) / 1000)
    } else if (focus.phase === 'breakover') {
      base = 'idle'
      label = 'Break’s over'
    }
  }

  const bubble = ui.bubble
  const asking =
    focus?.phase === 'timeup' ||
    focus?.phase === 'breakover' ||
    bubble?.kind === 'reminder' ||
    bubble?.kind === 'nudge' ||
    bubble?.kind === 'upnext'

  if (ui.listening) return { anim: 'listening', playKey: 0, mood: 'idle', level, label, time, asking }
  if (ui.thinking) return { anim: 'thinking', playKey: 0, mood: 'idle', level, label, time, asking }
  if (ui.speaking) return { anim: 'talk', playKey: 0, mood: 'happy', level, label, time, asking }
  if (ui.reaction) {
    const happy = ui.reaction.name.startsWith('celebrate') || ui.reaction.name === 'aww'
    return { anim: ui.reaction.name, then: base, playKey: ui.reaction.n, mood: happy ? 'happy' : mood, level, label, time, asking }
  }
  if (focus?.phase === 'timeup') return { anim: 'nudge1', then: 'idle', playKey: pulse, mood, level, label, time, asking }
  if (focus?.phase === 'breakover') return { anim: 'stir', then: 'idle', playKey: pulse, mood, level, label, time, asking }
  if (bubble?.kind === 'nudge') return { anim: 'nudge2', then: base, playKey: pulse, mood, level, label, time, asking }
  if (bubble?.kind === 'reminder') return { anim: 'lookUp', playKey: 0, mood, level, label, time, asking }
  if (bubble?.kind === 'say' && bubble.happy) return { anim: base, playKey: 0, mood: 'happy', level, label, time, asking }
  return { anim: base, playKey: 0, mood, level, label, time, asking }
}
