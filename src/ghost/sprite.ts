/**
 * Akyu's ghost as the site uses it. The art itself is text grids in `art.ts`,
 * put together by `compose.ts` and animated by `anims.ts`; this file is the
 * small surface the components need: moods, the box the ghost fills at rest,
 * and a pose's pixels in a tone and fill level.
 *
 * The body doubles as a vessel: below the fill line it is coloured, above it
 * empty. That fill level is how the ghost shows time left, on every frame.
 */

import { FRAME_H, FRAME_W, ICON_16 } from './art.ts'
import { REST, layers, paint, type Pose } from './compose.ts'
import { BLUSH, EMPTY, EMPTY_SHADE, INK, INK_SOFT, TONES, type ToneName } from './palette.ts'

export { BLUSH, EMPTY, EMPTY_SHADE, INK, INK_SOFT, TONES, type ToneName } from './palette.ts'
export { FRAME_H, FRAME_W } from './art.ts'
export type { Pose } from './compose.ts'

/** The moods the site's components ask for. Each is a face (and for 'left'/'right', a look). */
export type Mood = 'idle' | 'blink' | 'left' | 'right' | 'happy' | 'rest'

const MOOD_POSE: Record<Mood, Partial<Pose>> = {
  idle: {},
  blink: { eyes: 'shut' },
  left: { eyeDx: -1 },
  right: { eyeDx: 1 },
  happy: { eyes: 'happy', mouth: 'open' },
  rest: { eyes: 'sleepy', mouth: 'small' },
}

/** The resting pose for a mood, with any other changes on top. */
export function poseFor(mood: Mood, changes: Partial<Pose> = {}): Pose {
  return { ...REST, ...MOOD_POSE[mood], ...changes }
}

/**
 * The box the ghost fills when it is at rest, in frame pixels. It is the
 * sprite's viewBox: moves, hops and effects draw outside it (the SVG lets them
 * overflow), so a ghost on the page takes the same space whatever it is doing.
 */
export const REST_BOX = (() => {
  const grid = paint(layers(REST), 'mint', 1)
  let x0 = FRAME_W
  let y0 = FRAME_H
  let x1 = 0
  let y1 = 0
  grid.forEach((row, y) =>
    row.forEach((color, x) => {
      if (!color) return
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }),
  )
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
})()

/** Every painted pixel of a pose as [x, y, colour], in frame pixels. */
export function pixels(pose: Pose, tone: ToneName, level: number): Array<[number, number, string]> {
  const out: Array<[number, number, string]> = []
  paint(layers(pose), tone, level).forEach((row, y) =>
    row.forEach((color, x) => {
      if (color) out.push([x, y, color])
    }),
  )
  return out
}

/** The hand-drawn 16 x 16 favicon's pixels, filled to `level` like the sprite. */
export function iconPixels(tone: ToneName, level: number): Array<[number, number, string]> {
  // Rows with body in them (base, shade or highlight) set where the fill line goes.
  const bodyRows = ICON_16.flatMap((row, y) => (/[osl]/.test(row) ? [y] : []))
  const top = bodyRows[0]
  const bottom = bodyRows[bodyRows.length - 1]
  const cut = top + Math.round((1 - level) * (bottom - top + 1))
  const t = TONES[tone]
  const out: Array<[number, number, string]> = []
  ICON_16.forEach((row, y) =>
    [...row].forEach((mark, x) => {
      if (mark === '.') return
      let color: string
      if (mark === '#' || mark === 'i') color = INK
      else if (mark === 'h') color = INK_SOFT
      else if (mark === 'w') color = EMPTY
      else if (mark === 'b') color = BLUSH
      else if (y < cut) color = mark === 's' ? EMPTY_SHADE : EMPTY
      else if (y === cut) color = t.light
      else color = mark === 's' ? t.shade : mark === 'l' ? t.light : t.base
      out.push([x, y, color])
    }),
  )
  return out
}
