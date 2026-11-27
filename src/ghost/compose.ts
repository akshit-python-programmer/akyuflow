/**
 * Puts one picture of the ghost together from the grids in `art.ts`, then
 * colours it for a tone and a fill level.
 *
 * A picture is four layers, each a FRAME_W x FRAME_H grid of letters:
 * outline ('#'), body ('o' base, 's' shade, 'l' highlight), face ('i' ink,
 * 'w' glint, 's' eyelid, 'b' blush) and effects (colour letters, see FX).
 * Colour comes last, so the timer's fill level works the same on every frame
 * of every animation.
 */

import {
  ARMS,
  ARM_MIRROR,
  BLUSH_ROW,
  BLUSH_X,
  BLUSH_Y,
  BODY,
  BOX_X,
  BOX_Y,
  EYES,
  EYES_X,
  EYES_Y,
  FRAME_H,
  FRAME_W,
  FX,
  LEAN_ROW,
  LIFT_ROW,
  MOUTHS,
  MOUTH_X,
  MOUTH_Y,
  SIDE_DROP,
  TAILS,
  TAIL_TOP,
  TAIL_UPPER,
  TILT_ROW,
  WIDE_SPLIT,
  WIDE_SPLIT_TAIL,
  WISPS,
  WISP_STARTS,
  type ArmName,
  type EyesName,
  type FxName,
  type MouthName,
  type TailName,
} from './art.ts'
import { BLUSH, EMPTY, EMPTY_SHADE, INK, TONES, type ToneName } from './palette.ts'

/** An effect and where its top left goes, in box coordinates. Effects do not move with the ghost. */
export type FxPlace = readonly [FxName, number, number]

/** Everything that can change from one frame to the next. Offsets are in sprite pixels. */
export interface Pose {
  eyes: EyesName
  mouth: MouthName
  blush: boolean
  tail: TailName
  /** The head and upper body move this far sideways; the tail stays. */
  lean: number
  /** Only the top of the head moves this far sideways: a small head tilt. */
  tilt: number
  /** Rows the head rises (stretch, positive) or sinks (squash, negative) while the tail stays. */
  stretch: number
  /** 1 is a pixel wider on each side (for squashes), -1 is the narrow side view (for a spin). */
  width: -1 | 0 | 1
  armL: ArmName
  armR: ArmName
  /** The whole ghost moves this far. Negative dy is up. */
  dx: number
  dy: number
  /** The eyes move this far inside the face: where the ghost is looking. */
  eyeDx: number
  eyeDy: number
  fx: readonly FxPlace[]
}

export const REST: Pose = {
  eyes: 'open',
  mouth: 'smile',
  blush: true,
  tail: 'still',
  lean: 0,
  tilt: 0,
  stretch: 0,
  width: 0,
  armL: 'none',
  armR: 'none',
  dx: 0,
  dy: 0,
  eyeDx: 0,
  eyeDy: 0,
  fx: [],
}

export interface Layers {
  outline: string[][]
  body: string[][]
  face: string[][]
  fx: string[][]
  /** First and last frame rows of the body, counting rows that fall outside the frame. */
  span: [number, number]
}

function blank(): string[][] {
  return Array.from({ length: FRAME_H }, () => Array<string>(FRAME_W).fill('.'))
}

function inFrame(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < FRAME_W && y < FRAME_H
}

/**
 * Where a column of the art lands for each width: a list, because widening
 * repeats the two columns either side of a split. The head and body split
 * through the middle of the face; the tail splits at WIDE_SPLIT_TAIL, which
 * is inside the middle wisp in every pose, so no outline is ever doubled.
 */
function columns(x: number, width: Pose['width'], row: number): number[] {
  if (width === 1) {
    const split = row >= TAIL_TOP ? WIDE_SPLIT_TAIL : WIDE_SPLIT
    if (x < split) return [x - 1]
    if (x === split) return [split - 1, split]
    if (x === split + 1) return [split + 1, split + 2]
    return [x + 1]
  }
  if (width === -1) {
    const [first, last] = SIDE_DROP
    const dropped = last - first + 1
    const recentre = Math.floor(dropped / 2)
    if (x < first) return [x + recentre]
    if (x > last) return [x - dropped + recentre]
    return []
  }
  return [x]
}

/** The ghost's layers for one pose. */
export function layers(pose: Pose): Layers {
  const out: Layers = { outline: blank(), body: blank(), face: blank(), fx: blank(), span: [Infinity, -Infinity] }

  /** Frame pixels for one cell of the art. `row` is the art's row; `drawnAt` is where it goes in the box. */
  const place = (boxX: number, row: number, drawnAt = row): Array<[number, number]> => {
    const lift = row < LIFT_ROW ? -pose.stretch : 0
    const shift = (row < LEAN_ROW ? pose.lean : 0) + (row < TILT_ROW ? pose.tilt : 0)
    const y = BOX_Y + pose.dy + drawnAt + lift
    return columns(boxX, pose.width, row).map((x) => [BOX_X + pose.dx + shift + x, y])
  }

  const put = (boxX: number, row: number, mark: string, drawnAt = row) => {
    if (mark === '.') return
    for (const [x, y] of place(boxX, row, drawnAt)) {
      if (mark !== '#') out.span = [Math.min(out.span[0], y), Math.max(out.span[1], y)]
      if (!inFrame(x, y)) continue
      out.outline[y][x] = mark === '#' ? '#' : '.'
      out.body[y][x] = mark === '#' ? '.' : mark
    }
  }

  // Lower body and tail first, so a squashed head can sit over the rows it replaces.
  BODY.forEach((line, row) => {
    if (row >= LIFT_ROW) [...line].forEach((mark, x) => put(x, row, mark))
  })
  TAIL_UPPER.forEach((line, y) => [...line].forEach((mark, x) => put(x, TAIL_TOP + y, mark)))
  const wispTop = TAIL_TOP + TAIL_UPPER.length
  TAILS[pose.tail].forEach((wisp, i) => {
    WISPS[i][wisp].forEach((line, y) => [...line].forEach((mark, x) => put(WISP_STARTS[i] + x, wispTop + y, mark)))
  })
  // A stretched body repeats LIFT_ROW in the gap the head leaves behind.
  for (let gap = 1; gap <= pose.stretch; gap++) {
    ;[...BODY[LIFT_ROW]].forEach((mark, x) => put(x, LIFT_ROW, mark, LIFT_ROW - gap))
  }
  BODY.forEach((line, row) => {
    if (row < LIFT_ROW) [...line].forEach((mark, x) => put(x, row, mark))
  })

  // Arms grow out of the sides. The left one is the right one mirrored about the waist's middle.
  // Light comes from the top left, which falls on the left arm, so it has no shade.
  const arm = (name: ArmName, mirror: boolean) => {
    if (name === 'none') return
    const { x, y, rows } = ARMS[name]
    rows.forEach((line, dy) =>
      [...line].forEach((mark, dx) =>
        put(mirror ? ARM_MIRROR - (x + dx) : x + dx, y + dy, mirror && mark === 's' ? 'o' : mark),
      ),
    )
  }
  arm(pose.armR, false)
  arm(pose.armL, true)

  // The face is drawn only on the body, so a glance can never paint over the outline.
  const face = (boxX: number, row: number, mark: string) => {
    if (mark === '.') return
    for (const [x, y] of place(boxX, row)) {
      if (inFrame(x, y) && out.body[y][x] !== '.') out.face[y][x] = mark
    }
  }
  if (pose.blush) [...BLUSH_ROW].forEach((mark, x) => face(BLUSH_X + x, BLUSH_Y, mark))
  MOUTHS[pose.mouth].forEach((row, y) => [...row].forEach((mark, x) => face(MOUTH_X + x, MOUTH_Y + y, mark)))
  EYES[pose.eyes].forEach((row, y) =>
    [...row].forEach((mark, x) => face(EYES_X + pose.eyeDx + x, EYES_Y + pose.eyeDy + y, mark)),
  )

  // Effects are placed in the box at rest, so they stay put while the ghost hops.
  for (const [name, fxX, fxY] of pose.fx) {
    FX[name].forEach((line, dy) =>
      [...line].forEach((mark, dx) => {
        const x = BOX_X + fxX + dx
        const y = BOX_Y + fxY + dy
        if (mark !== '.' && inFrame(x, y)) out.fx[y][x] = mark
      }),
    )
  }
  return out
}

/**
 * Row where the fill starts for a level between 0 (empty) and 1 (full),
 * measured on this frame's own body (including any part outside the frame),
 * so a squashed, hopping or peeking ghost still shows the same time left.
 */
export function cutRow(l: Layers, level: number): number {
  const [top, bottom] = l.span
  const clamped = Math.min(1, Math.max(0, level))
  return top + Math.round((1 - clamped) * (bottom - top + 1))
}

/** Colour of a body pixel: empty above the cut, the tone's light on it, the tone below. */
function bodyColor(zone: string, y: number, cut: number, tone: ToneName): string {
  const t = TONES[tone]
  if (y < cut) return zone === 's' ? EMPTY_SHADE : EMPTY
  if (y === cut) return t.light
  if (zone === 's') return t.shade
  if (zone === 'l') return t.light
  return t.base
}

const GLINT = '#ffffff'

/** Effect colours, all from the site's palette (--ink-soft and the three tones). */
export const FX_COLORS: Record<string, string> = {
  k: '#57547f',
  w: '#ffffff',
  p: TONES.peach.base,
  P: TONES.peach.shade,
  l: TONES.lilac.base,
  L: TONES.lilac.shade,
  m: TONES.mint.base,
  M: TONES.mint.shade,
  b: BLUSH,
}

/** Every painted pixel of a frame as a grid of colours (null where there is nothing). */
export function paint(l: Layers, tone: ToneName, level: number): Array<Array<string | null>> {
  const cut = cutRow(l, level)
  return l.body.map((row, y) =>
    row.map((zone, x) => {
      const e = l.fx[y][x]
      if (e !== '.') return FX_COLORS[e] ?? INK
      const f = l.face[y][x]
      if (f === 'i') return INK
      if (f === 'w') return GLINT
      if (f === 'b') return BLUSH
      if (f === 's') return bodyColor('s', y, cut, tone)
      if (l.outline[y][x] === '#') return INK
      if (zone !== '.') return bodyColor(zone, y, cut, tone)
      return null
    }),
  )
}
