/**
 * The ghost as a crisp SVG, and the hook that animates it.
 *
 * `useGhostPose` plays one of the animations in `anims.ts` frame by frame with
 * its hold times. While a calm loop plays (idle, focused, listening) it adds a
 * blink, a glance or a tail flick every few seconds. With reduced motion it
 * shows the animation's still frame and never starts a timer.
 */

import { useEffect, useMemo, useState } from 'react'
import { ANIMATIONS, IDLE_VARIANTS, IDLE_VARIANT_MS, RESTLESS, TICK_MS, type AnimationName } from './anims.ts'
import { REST_BOX, pixels, poseFor, type Mood, type Pose, type ToneName } from './sprite'
import './ghost.css'

/** True while the visitor asks for reduced motion. */
export function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)'
  const [calm, setCalm] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const list = window.matchMedia(query)
    const onChange = () => setCalm(list.matches)
    list.addEventListener('change', onChange)
    return () => list.removeEventListener('change', onChange)
  }, [])
  return calm
}

/** Where the pointer was last, as a fraction of the window's width: for "look at the cursor". */
let pointerX = 0.5
if (typeof window !== 'undefined') {
  window.addEventListener('pointermove', (event) => (pointerX = event.clientX / window.innerWidth), { passive: true })
}

function pickVariant(): AnimationName {
  const total = IDLE_VARIANTS.reduce((sum, v) => sum + v.weight, 0)
  let roll = Math.random() * total
  for (const variant of IDLE_VARIANTS) {
    roll -= variant.weight
    if (roll < 0) {
      if (variant.name === 'lookAtCursor') return pointerX < 0.5 ? 'glanceL' : 'glanceR'
      return variant.name
    }
  }
  return 'blink'
}

export interface GhostMotion {
  /** The face to wear underneath any animation. */
  mood?: Mood
  /** The animation to play. Without one the ghost holds still. */
  anim?: AnimationName
  /** What to play once a 'once' animation has finished (by default, hold still). */
  then?: AnimationName
  /** Change this number to play a 'once' animation again. */
  playKey?: number
  /** For talk: how loud the voice is, 0 to 1. */
  voice?: number
}

/** The pose to draw right now. */
export function useGhostPose({ mood = 'idle', anim, then, playKey = 0, voice = 0 }: GhostMotion): Pose {
  const calm = useReducedMotion()
  const [step, setStep] = useState<{ name: AnimationName | null; index: number }>({ name: anim ?? null, index: 0 })
  const [overlay, setOverlay] = useState<{ name: AnimationName; index: number } | null>(null)

  // A new animation (or the same one asked for again) starts from its first frame.
  useEffect(() => {
    setStep({ name: anim ?? null, index: 0 })
    setOverlay(null)
  }, [anim, playKey])

  // Move to the next frame once this one's hold is over. The timer only moves on from the
  // frame it was set for: if a new animation started in the meantime, a late timer does nothing.
  useEffect(() => {
    if (calm || !step.name) return
    const current = ANIMATIONS[step.name]
    if (current.play === 'select') return
    const timer = window.setTimeout(() => {
      setStep((now) => {
        if (now !== step) return now
        if (step.index + 1 < current.frames.length) return { name: step.name, index: step.index + 1 }
        if (current.play === 'loop') return { name: step.name, index: 0 }
        if (current.play === 'once') return { name: then ?? null, index: 0 }
        return now // 'hold' stays on its last frame.
      })
    }, current.frames[step.index].hold * TICK_MS)
    return () => window.clearTimeout(timer)
  }, [calm, step, then])

  // Now and then, a blink, a glance or a tail flick on top of a calm loop.
  const restless = !calm && step.name !== null && RESTLESS.includes(step.name)
  useEffect(() => {
    if (!restless || overlay) return
    const [shortest, longest] = IDLE_VARIANT_MS
    const timer = window.setTimeout(
      () => setOverlay({ name: pickVariant(), index: 0 }),
      shortest + Math.random() * (longest - shortest),
    )
    return () => window.clearTimeout(timer)
  }, [restless, overlay])

  useEffect(() => {
    if (!overlay) return
    const frames = ANIMATIONS[overlay.name].frames
    const timer = window.setTimeout(
      () =>
        setOverlay((now) => {
          if (now !== overlay) return now
          return overlay.index + 1 < frames.length ? { ...overlay, index: overlay.index + 1 } : null
        }),
      frames[overlay.index].hold * TICK_MS,
    )
    return () => window.clearTimeout(timer)
  }, [overlay])

  const base = poseFor(mood)
  if (calm) return anim ? { ...base, ...ANIMATIONS[anim].still } : base
  if (!step.name) return base

  const current = ANIMATIONS[step.name]
  const index =
    current.play === 'select' && 'levels' in current
      ? Math.max(0, current.levels.findLastIndex((min) => voice >= min))
      : Math.min(step.index, current.frames.length - 1)
  const pose: Pose = { ...base, ...current.frames[index].pose }
  // Blinks and glances only make sense on open eyes; a tail flick goes on anything.
  if (overlay && (pose.eyes === 'open' || overlay.name === 'tailFlick')) {
    return { ...pose, ...ANIMATIONS[overlay.name].frames[overlay.index].pose }
  }
  return pose
}

/** Merges each row's same-coloured neighbours into one rectangle per run. */
function buildPaths(pose: Pose, tone: ToneName, level: number): Array<[string, string]> {
  const rows = new Map<number, Map<number, string>>()
  for (const [x, y, color] of pixels(pose, tone, level)) {
    if (!rows.has(y)) rows.set(y, new Map())
    rows.get(y)!.set(x, color)
  }
  const byColor = new Map<string, string>()
  for (const [y, row] of rows) {
    for (const [x, color] of row) {
      if (row.get(x - 1) === color) continue
      let run = 1
      while (row.get(x + run) === color) run++
      byColor.set(color, `${byColor.get(color) ?? ''}M${x} ${y}h${run}v1h-${run}z`)
    }
  }
  return [...byColor]
}

interface GhostSpriteProps extends GhostMotion {
  /** CSS pixels per sprite pixel. Leave out to size the ghost from CSS instead. */
  unit?: number
  /** How full the ghost is, 0 to 1. */
  level?: number
  tone?: ToneName
  /** Idle animation (the old two-frame bob is now the full idle). */
  bob?: boolean
  /** Draw exactly this pose (the caller animates it). */
  pose?: Pose
  className?: string
  /** Give the ghost an accessible name; without one it is decorative. */
  label?: string
}

export function GhostSprite({
  unit,
  level = 1,
  tone = 'mint',
  mood = 'idle',
  anim,
  then,
  playKey,
  voice,
  bob = false,
  pose,
  className = '',
  label,
}: GhostSpriteProps) {
  const played = useGhostPose({ mood, anim: pose ? undefined : (anim ?? (bob ? 'idle' : undefined)), then, playKey, voice })
  const shown = pose ?? played
  // A new pose object arrives on every render; its text is what decides whether the drawing changed.
  const key = JSON.stringify(shown)
  const paths = useMemo(() => buildPaths(JSON.parse(key) as Pose, tone, level), [key, tone, level])
  const { x, y, w, h } = REST_BOX
  return (
    <svg
      className={`ghost ${className}`}
      viewBox={`${x} ${y} ${w} ${h}`}
      width={unit ? w * unit : undefined}
      height={unit ? h * unit : undefined}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {paths.map(([color, d]) => (
        <path key={color} d={d} fill={color} />
      ))}
    </svg>
  )
}
