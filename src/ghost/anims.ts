/**
 * The ghost's animations as lists of poses with hold times.
 *
 * Time is counted in ticks of 1/12 s. A frame's `hold` is how many ticks it
 * stays: long holds at the ends of a move are what make it ease in and out.
 *
 * Two kinds:
 * - full animations set the whole pose (idle, look);
 * - overlays change only a few parts (the eyes for a blink, the tail for a
 *   flick) and play on top of whatever full animation is running, so eyes,
 *   body and tail never move in lockstep.
 *
 * `still` is the single frame shown when the user asks for reduced motion.
 */

import { REST, type FxPlace, type Pose } from './compose.ts'

export const TICK_MS = 1000 / 12

export interface Frame {
  pose: Partial<Pose>
  hold: number
}

export interface Animation {
  /**
   * 'loop' repeats, 'once' plays and hands back, 'hold' stops on its last
   * frame, 'select' never plays by itself: code picks the frame (talk picks a
   * mouth by how loud the voice is).
   */
  play: 'loop' | 'once' | 'hold' | 'select'
  /** True when the frames change only some parts and play over another animation. */
  overlay: boolean
  frames: Frame[]
  still: Partial<Pose>
  /** For 'select': the lowest voice level (0 to 1) at which each frame is picked. */
  levels?: readonly number[]
}

const f = (hold: number, pose: Partial<Pose> = {}): Frame => ({ hold, pose })

/** Idle's frames, also used by the app's long idle below. */
const IDLE_FRAMES: Frame[] = [
  f(5),
  f(2, { stretch: 1 }),
  f(3, { dy: -1, tail: 'swayL' }),
  f(5, { dy: -2, tail: 'swayL' }),
  f(3, { dy: -2 }),
  f(2, { dy: -2, stretch: -1 }),
  f(3, { dy: -1, tail: 'swayR' }),
  f(4, { tail: 'swayR' }),
]

/** Idle's frames with some parts changed on the frames from `first` to `last`: an overlay, baked in. */
const over = (first: number, last: number, pose: Partial<Pose>): Frame[] =>
  IDLE_FRAMES.map((frame, i) => (i >= first && i <= last ? { hold: frame.hold, pose: { ...frame.pose, ...pose } } : frame))

const HAPPY = { eyes: 'happy', mouth: 'open' } as const
const BLANK_FACE = { eyes: 'none', mouth: 'none', blush: false } as const

/**
 * Confetti for the big celebration, `step` frames after it starts. Each piece
 * falls 3 pixels a frame and drifts a pixel from side to side. Pieces over the
 * ghost stop above its head, so they never cover the face.
 */
const CONFETTI: ReadonlyArray<readonly [FxPlace[0], number, number, number]> = [
  ['confettiMint', -2, -10, 1],
  ['confettiPeach', 2, -14, -1],
  ['confettiLilac', 30, -9, -1],
  ['confettiBlush', 33, -13, 1],
  ['confettiPeach', 28, -17, 1],
  ['confettiLilac', 0, -18, 1],
  ['confettiBlush', 11, -11, -1],
  ['confettiMint', 18, -15, 1],
  ['confettiPeach', 19, -12, -1],
]

function confetti(step: number): FxPlace[] {
  return CONFETTI.flatMap(([name, x, y, drift]) => {
    const fy = y + step * 3
    const fx = x + (step % 2 === 0 ? 0 : drift)
    const overHead = fx > 4 && fx < 27
    return fy >= -12 && fy < (overHead ? -4 : 33) ? [[name, fx, fy] as const] : []
  })
}

/** The thinking dots, rising up and to the right of the head. */
const DOT_1: FxPlace = ['speck', 24, 10]
const DOT_2: FxPlace = ['dot', 26, 7]
const DOT_3: FxPlace = ['dot', 29, 3]

export const ANIMATIONS = {
  /**
   * A slow 2-pixel float. The head leads each move by a pixel (a one-pixel
   * stretch going up, a one-pixel squash coming down), the body follows and
   * the tail swings a frame after that, the way cloth trails a moving hand.
   * Longest holds at the top and the bottom, so it eases.
   */
  idle: {
    play: 'loop',
    overlay: false,
    frames: IDLE_FRAMES,
    still: {},
  },

  /** Open, half, shut, half, open. Plays over idle. */
  blink: {
    play: 'once',
    overlay: true,
    frames: [f(1, { eyes: 'half' }), f(2, { eyes: 'shut' }), f(1, { eyes: 'half' })],
    still: {},
  },

  /** A look to the side and back, eyes only. Plays over idle. */
  glanceL: { play: 'once', overlay: true, frames: [f(14, { eyeDx: -1 })], still: {} },
  glanceR: { play: 'once', overlay: true, frames: [f(14, { eyeDx: 1 })], still: {} },

  /** A small flick of the tail. Plays over idle. */
  tailFlick: {
    play: 'once',
    overlay: true,
    frames: [f(2, { tail: 'rippleA' }), f(2, { tail: 'rippleB' }), f(2, { tail: 'swayL' })],
    still: {},
  },

  /** Eyes lead, the head leans a beat later, the tail swings the other way last. Played backwards to return. */
  lookL: {
    play: 'hold',
    overlay: false,
    frames: [
      f(2, { eyeDx: -1 }),
      f(2, { eyeDx: -1, lean: -1 }),
      f(8, { eyeDx: -1, lean: -1, tail: 'swayR' }),
    ],
    still: { eyeDx: -1 },
  },
  lookR: {
    play: 'hold',
    overlay: false,
    frames: [
      f(2, { eyeDx: 1 }),
      f(2, { eyeDx: 1, lean: 1 }),
      f(8, { eyeDx: 1, lean: 1, tail: 'swayL' }),
    ],
    still: { eyeDx: 1 },
  },
  lookUp: {
    play: 'hold',
    overlay: false,
    frames: [
      f(2, { eyeDy: -1 }),
      f(2, { eyeDy: -1, stretch: 1 }),
      f(8, { eyeDy: -1, stretch: 1, tail: 'rippleA' }),
    ],
    still: { eyeDy: -1 },
  },

  /** Four mouths: closed, small, open, wide. Code picks one by voice level; plays over idle. */
  talk: {
    play: 'select',
    overlay: true,
    frames: [
      f(1, { mouth: 'smile' }),
      f(1, { mouth: 'talkSmall' }),
      f(1, { mouth: 'open' }),
      f(1, { mouth: 'talkWide' }),
    ],
    levels: [0, 0.15, 0.4, 0.7],
    still: { mouth: 'smile' },
  },

  /**
   * Leans in with wide eyes; the top of the head perks to one side like an
   * ear, then a slow nod. The lean is held so it reads as attention.
   */
  listening: {
    play: 'loop',
    overlay: false,
    frames: [
      f(10, { lean: 1, eyes: 'surprised' }),
      f(3, { lean: 1, tilt: 1, eyes: 'surprised' }),
      f(14, { lean: 1, tilt: 1, eyes: 'surprised', tail: 'swayL' }),
      f(3, { lean: 1, eyes: 'surprised' }),
      f(2, { lean: 1, stretch: -1, eyes: 'surprised' }),
      f(8, { lean: 1, eyes: 'surprised', tail: 'swayR' }),
    ],
    still: { lean: 1, eyes: 'surprised' },
  },

  /** Eyes up and to the side, the head sways slowly, three dots rise one by one. */
  thinking: {
    play: 'loop',
    overlay: false,
    frames: [
      f(6, { eyeDx: 1, eyeDy: -1, mouth: 'small' }),
      f(6, { eyeDx: 1, eyeDy: -1, mouth: 'small', tilt: 1, fx: [DOT_1] }),
      f(6, { eyeDx: 1, eyeDy: -1, mouth: 'small', tilt: 1, fx: [DOT_1, DOT_2] }),
      f(8, { eyeDx: 1, eyeDy: -1, mouth: 'small', fx: [DOT_1, DOT_2, DOT_3] }),
      f(6, { eyeDx: 1, eyeDy: -1, mouth: 'small', tilt: -1, fx: [DOT_1, DOT_2, DOT_3] }),
      f(4, { eyeDx: 1, eyeDy: -1, mouth: 'small', tilt: -1 }),
    ],
    still: { eyeDx: 1, eyeDy: -1, mouth: 'small', fx: [DOT_1, DOT_2, DOT_3] },
  },

  /** Like idle but calmer: one pixel of float, slower, determined face. */
  focused: {
    play: 'loop',
    overlay: false,
    frames: [
      f(10, { eyes: 'focused', mouth: 'flat' }),
      f(3, { eyes: 'focused', mouth: 'flat', stretch: 1 }),
      f(10, { eyes: 'focused', mouth: 'flat', dy: -1, tail: 'swayL' }),
      f(3, { eyes: 'focused', mouth: 'flat', dy: -1, stretch: -1 }),
    ],
    still: { eyes: 'focused', mouth: 'flat' },
  },

  /**
   * Rises from the bottom edge of the frame (the screen edge), looks left and
   * right, gives a little bob, then ducks back fast. A stretched frame on the
   * way down works as a smear.
   */
  peeking: {
    play: 'once',
    overlay: false,
    frames: [
      f(6, { dy: 36 }),
      f(1, { dy: 26, stretch: 1 }),
      f(2, { dy: 18, stretch: 1 }),
      f(2, { dy: 13, stretch: -1 }),
      f(6, { dy: 14 }),
      f(8, { dy: 14, eyeDx: -1 }),
      f(8, { dy: 14, eyeDx: 1 }),
      f(4, { dy: 14, eyes: 'happy' }),
      f(2, { dy: 13, eyes: 'happy', stretch: 1 }),
      f(1, { dy: 20, stretch: 2, eyes: 'shut' }),
      f(1, { dy: 30, stretch: 1, eyes: 'shut' }),
      f(6, { dy: 36 }),
    ],
    still: { dy: 14 },
  },

  /** Asleep: eyes closed, a slow one-pixel breath, a z that rises and grows. */
  sleeping: {
    play: 'loop',
    overlay: false,
    frames: [
      f(9, { eyes: 'sleepy', mouth: 'small', dy: 1, fx: [['speck', 24, 14]] }),
      f(9, { eyes: 'sleepy', mouth: 'small', dy: 1, stretch: -1, fx: [['zSmall', 25, 10]] }),
      f(9, { eyes: 'sleepy', mouth: 'small', dy: 1, stretch: -1, fx: [['zSmall', 27, 7]] }),
      f(9, { eyes: 'sleepy', mouth: 'small', dy: 1, fx: [['zBig', 29, 2]] }),
      f(6, { eyes: 'sleepy', mouth: 'small', dy: 1 }),
    ],
    still: { eyes: 'sleepy', mouth: 'small', dy: 1, fx: [['zSmall', 25, 10]] },
  },

  /** Small win: a happy squint and one hop, with a crouch before and a squash after. */
  celebrateSmall: {
    play: 'once',
    overlay: false,
    frames: [
      f(3, { ...HAPPY, stretch: -1 }),
      f(1, { ...HAPPY, dy: -2, stretch: 1 }),
      f(1, { ...HAPPY, dy: -4 }),
      f(3, { ...HAPPY, dy: -5 }),
      f(1, { ...HAPPY, dy: -3, stretch: 1 }),
      f(2, { ...HAPPY, stretch: -1, width: 1 }),
      f(4, { ...HAPPY }),
    ],
    still: HAPPY,
  },

  /** Medium win: crouch, hop, a quick spin (side, back, side) at the top, sparkles, landing. */
  celebrateMedium: {
    play: 'once',
    overlay: false,
    frames: [
      f(3, { ...HAPPY, stretch: -1, width: 1 }),
      f(1, { ...HAPPY, dy: -3, stretch: 2 }),
      f(1, { ...BLANK_FACE, dy: -5, width: -1, fx: [['twinkle', 1, 15]] }),
      f(1, { ...BLANK_FACE, dy: -6, tail: 'swayR', fx: [['sparkle', 0, 13]] }),
      f(1, { ...BLANK_FACE, dy: -6, width: -1, fx: [['sparkle', 0, 13], ['twinkle', 30, 9]] }),
      f(3, { ...HAPPY, dy: -6, fx: [['sparkleBig', -2, 10], ['sparkle', 29, 8]] }),
      f(1, { ...HAPPY, dy: -3, stretch: 1, fx: [['sparkle', -1, 11], ['sparkleBig', 28, 6]] }),
      f(2, { ...HAPPY, stretch: -1, width: 1, fx: [['twinkle', 0, 12], ['sparkle', 30, 7]] }),
      f(5, { ...HAPPY, fx: [['twinkle', 31, 8]] }),
    ],
    still: { ...HAPPY, fx: [['sparkle', 0, 13], ['sparkle', 29, 8]] },
  },

  /**
   * Big win: a slow crouch (anticipation), a big stretched jump, a hang at
   * the top, a stretched fall, a wide landing squash, then confetti settling.
   */
  celebrateBig: {
    play: 'once',
    overlay: false,
    frames: [
      f(3, { ...HAPPY, stretch: -1 }),
      f(4, { eyes: 'happy', mouth: 'smile', stretch: -2, width: 1 }),
      f(1, { eyes: 'happy', mouth: 'talkWide', dy: -3, stretch: 2, fx: confetti(0) }),
      f(1, { eyes: 'happy', mouth: 'talkWide', dy: -7, stretch: 1, fx: confetti(1) }),
      f(3, { eyes: 'happy', mouth: 'talkWide', dy: -9, fx: confetti(2) }),
      f(1, { eyes: 'happy', mouth: 'talkWide', dy: -7, stretch: 1, fx: confetti(3) }),
      f(1, { ...HAPPY, dy: -3, stretch: 2, fx: confetti(4) }),
      f(2, { ...HAPPY, stretch: -2, width: 1, fx: confetti(5) }),
      f(2, { ...HAPPY, stretch: -1, fx: confetti(6) }),
      f(2, { ...HAPPY, fx: confetti(7) }),
      f(3, { ...HAPPY, fx: confetti(8) }),
      f(3, { ...HAPPY, fx: confetti(9) }),
    ],
    still: { ...HAPPY, fx: confetti(4) },
  },

  /** Gentlest nudge: a glance toward the task and a tiny wave. */
  nudge1: {
    play: 'once',
    overlay: false,
    frames: [
      f(3, { eyeDx: 1 }),
      f(3, { eyeDx: 1, armR: 'up' }),
      f(3, { eyeDx: 1, armR: 'out' }),
      f(3, { eyeDx: 1, armR: 'up' }),
      f(4, { eyeDx: 1, armR: 'out' }),
      f(4, { eyeDx: 1 }),
    ],
    still: { eyeDx: 1, armR: 'up' },
  },

  /** Second nudge: floats a little closer, waves, and floats back. */
  nudge2: {
    play: 'once',
    overlay: false,
    frames: [
      f(2, { dx: -1, lean: -1, eyeDx: -1 }),
      f(2, { dx: -2, lean: -1, eyeDx: -1, tail: 'swayR' }),
      f(3, { dx: -3, eyeDx: -1, tail: 'swayR' }),
      f(3, { dx: -3, armL: 'up' }),
      f(3, { dx: -3, armL: 'out' }),
      f(3, { dx: -3, armL: 'up' }),
      f(3, { dx: -3, armL: 'out', ...HAPPY }),
      f(4, { dx: -3, ...HAPPY }),
      f(3, { dx: -2, lean: 1, tail: 'swayL' }),
      f(3, { dx: -1, tail: 'swayL' }),
    ],
    still: { armL: 'up' },
  },

  /** Strongest nudge, still kind: one bounce, then points at the task and looks at it. */
  nudge3: {
    play: 'once',
    overlay: false,
    frames: [
      f(2, { stretch: -1 }),
      f(1, { ...HAPPY, dy: -2, stretch: 1 }),
      f(2, { ...HAPPY, dy: -3 }),
      f(1, { ...HAPPY, dy: -1, stretch: 1 }),
      f(2, { stretch: -1, width: 1 }),
      f(2, { eyeDx: 1 }),
      f(10, { eyeDx: 1, armR: 'point', lean: 1, tail: 'swayL' }),
      f(3, { eyeDx: 1 }),
    ],
    still: { eyeDx: 1, armR: 'point' },
  },

  /** A missed task: soft sad eyes and a droop, a breath, then back to a small smile. */
  aww: {
    play: 'once',
    overlay: false,
    frames: [
      f(4, { eyes: 'sadSoft', mouth: 'flat' }),
      f(3, { eyes: 'sadSoft', mouth: 'flat', stretch: -1 }),
      f(12, { eyes: 'sadSoft', mouth: 'flat', stretch: -1, dy: 1 }),
      f(2, { eyes: 'shut', mouth: 'flat', stretch: -1, dy: 1 }),
      f(3, { eyes: 'open', mouth: 'flat' }),
      f(2, { eyes: 'open', mouth: 'smile', stretch: 1 }),
      f(8, { eyes: 'happy', mouth: 'smile' }),
    ],
    still: { eyes: 'sadSoft', mouth: 'smile' },
  },

  // ---------- for the Windows app ----------
  // The desktop ghost plays fixed sequences (it rests on a still frame after ten seconds), and
  // it needs a few moves the site does not: being dragged, landing, waking up, talking.

  /** Nine seconds of idle with a blink in the second float and a glance in the third, baked in. */
  idleLong: {
    play: 'loop',
    overlay: false,
    frames: [...IDLE_FRAMES, ...over(1, 1, { eyes: 'shut' }), ...over(3, 5, { eyeDx: -1 }), ...IDLE_FRAMES],
    still: {},
  },

  /** The app's peeking state: half hidden at the bottom of its window, looking left and right. */
  peekLoop: {
    play: 'loop',
    overlay: false,
    frames: [
      f(8, { dy: 14, eyeDx: -1 }),
      f(8, { dy: 14, eyeDx: 1 }),
      f(2, { dy: 14, eyes: 'shut' }),
      f(10, { dy: 14 }),
    ],
    still: { dy: 14 },
  },

  /** Dangling while dragged: stretched, wide-eyed, the hem fluttering. Loops. */
  held: {
    play: 'loop',
    overlay: false,
    frames: [
      f(2, { stretch: 1, eyes: 'surprised', mouth: 'o', tail: 'rippleA' }),
      f(2, { stretch: 2, eyes: 'surprised', mouth: 'o', tail: 'swayL' }),
      f(2, { stretch: 1, eyes: 'surprised', mouth: 'o', tail: 'rippleB' }),
      f(2, { stretch: 2, eyes: 'surprised', mouth: 'o', tail: 'swayR' }),
    ],
    still: { stretch: 1, eyes: 'surprised', mouth: 'o' },
  },

  /** Let go: a wide squash, a little rebound, settled. */
  land: {
    play: 'once',
    overlay: false,
    frames: [
      f(1, { stretch: -2, width: 1, eyes: 'shut', mouth: 'flat' }),
      f(2, { stretch: -1, eyes: 'half', mouth: 'flat' }),
      f(2, { stretch: 1, tail: 'rippleA' }),
      f(3, { tail: 'rippleB' }),
    ],
    still: {},
  },

  /** Waking from a snooze: a long stretch with a big yawn, a blink, a smile. */
  yawn: {
    play: 'once',
    overlay: false,
    frames: [
      f(3, { eyes: 'shut', mouth: 'small' }),
      f(3, { eyes: 'shut', mouth: 'o', stretch: 1 }),
      f(9, { eyes: 'shut', mouth: 'talkWide', stretch: 2 }),
      f(3, { eyes: 'shut', mouth: 'o', stretch: 1 }),
      f(3, { eyes: 'half', mouth: 'small', stretch: -1 }),
      f(3, { eyes: 'half' }),
      f(5, {}),
    ],
    still: {},
  },

  /** The mouse over a sleeping ghost: an eye half opens, then back to sleep. */
  stir: {
    play: 'once',
    overlay: false,
    frames: [
      f(6, { eyes: 'half', mouth: 'small' }),
      f(6, { eyes: 'sleepy', mouth: 'small' }),
      f(5, { eyes: 'sleepy', mouth: 'small', stretch: -1 }),
    ],
    still: { eyes: 'sleepy', mouth: 'small' },
  },

  /** The mouse over a focused ghost: it looks up, blinks, and goes back to work. */
  glanceUp: {
    play: 'once',
    overlay: false,
    frames: [
      f(7, { eyes: 'focused', mouth: 'flat', eyeDy: -1 }),
      f(1, { eyes: 'half', mouth: 'flat' }),
      f(6, { eyes: 'focused', mouth: 'flat' }),
    ],
    still: { eyes: 'focused', mouth: 'flat' },
  },

  /** Talking as a fixed loop of mouths, for when no voice level is known. */
  talkLoop: {
    play: 'loop',
    overlay: false,
    frames: [
      f(2, { mouth: 'talkSmall' }),
      f(2, { mouth: 'open' }),
      f(1, { mouth: 'smile' }),
      f(2, { mouth: 'talkWide' }),
      f(2, { mouth: 'talkSmall', eyes: 'half' }),
      f(1, { mouth: 'smile' }),
    ],
    still: { mouth: 'smile' },
  },
} as const satisfies Record<string, Animation>

export type AnimationName = keyof typeof ANIMATIONS

/** A frame's full pose: the base pose with the frame's changes on top. */
export function poseOf(frame: Frame, base: Pose = REST): Pose {
  return { ...base, ...frame.pose }
}

/**
 * While idling, every IDLE_VARIANT_MS (a random time between the two) the
 * ghost picks one of these by weight and plays it over idle, so the short
 * idle loop never shows for long on its own. 'lookAtCursor' is a glance
 * toward the side the pointer is on (glanceL or glanceR).
 */
export const IDLE_VARIANTS = [
  { name: 'blink', weight: 5 },
  { name: 'glanceL', weight: 1 },
  { name: 'glanceR', weight: 1 },
  { name: 'tailFlick', weight: 2 },
  { name: 'lookAtCursor', weight: 2 },
] as const

export const IDLE_VARIANT_MS = [4000, 10000] as const

/** Animations that blink and glance now and then while they loop. */
export const RESTLESS: readonly AnimationName[] = ['idle', 'focused', 'listening']
