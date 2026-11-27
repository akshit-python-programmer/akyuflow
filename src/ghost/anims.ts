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

const HAPPY = { eyes: 'happy', mouth: 'open' } as const
const BLANK_FACE = { eyes: 'none', mouth: 'none', blush: false } as const

/**
 * Confetti for the big celebration, `step` frames after it starts. Each piece
 * falls 3 pixels a frame and drifts a pixel from side to side. Pieces over the
 * ghost stop above its head, so they never cover the face.
 */
const CONFETTI: ReadonlyArray<readonly [FxPlace[0], number, number, number]> = [
  ['confettiMint', -5, -10, 1],
  ['confettiPeach', -1, -14, -1],
  ['confettiLilac', 33, -9, -1],
  ['confettiBlush', 36, -13, 1],
  ['confettiPeach', 31, -17, 1],
  ['confettiLilac', -3, -18, 1],
  ['confettiBlush', 8, -11, -1],
  ['confettiMint', 15, -15, 1],
  ['confettiPeach', 22, -12, -1],
]

function confetti(step: number): FxPlace[] {
  return CONFETTI.flatMap(([name, x, y, drift]) => {
    const fy = y + step * 3
    const fx = x + (step % 2 === 0 ? 0 : drift)
    const overHead = fx > 0 && fx < 31
    return fy >= -12 && fy < (overHead ? -4 : 33) ? [[name, fx, fy] as const] : []
  })
}

/** The thinking dots, rising up and to the right of the head. */
const DOT_1: FxPlace = ['speck', 27, 7]
const DOT_2: FxPlace = ['dot', 29, 4]
const DOT_3: FxPlace = ['dot', 32, 0]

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
    frames: [
      f(5),
      f(2, { stretch: 1 }),
      f(3, { dy: -1, tail: 'swayL' }),
      f(5, { dy: -2, tail: 'swayL' }),
      f(3, { dy: -2 }),
      f(2, { dy: -2, stretch: -1 }),
      f(3, { dy: -1, tail: 'swayR' }),
      f(4, { tail: 'swayR' }),
    ],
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
      f(6, { dy: 38 }),
      f(1, { dy: 28, stretch: 1 }),
      f(2, { dy: 20, stretch: 1 }),
      f(2, { dy: 15, stretch: -1 }),
      f(6, { dy: 16 }),
      f(8, { dy: 16, eyeDx: -1 }),
      f(8, { dy: 16, eyeDx: 1 }),
      f(4, { dy: 16, eyes: 'happy' }),
      f(2, { dy: 15, eyes: 'happy', stretch: 1 }),
      f(1, { dy: 22, stretch: 2, eyes: 'shut' }),
      f(1, { dy: 32, stretch: 1, eyes: 'shut' }),
      f(6, { dy: 38 }),
    ],
    still: { dy: 16 },
  },

  /** Asleep: eyes closed, a slow one-pixel breath, a z that rises and grows. */
  sleeping: {
    play: 'loop',
    overlay: false,
    frames: [
      f(9, { eyes: 'sleepy', mouth: 'small', dy: 1, fx: [['speck', 27, 11]] }),
      f(9, { eyes: 'sleepy', mouth: 'small', dy: 1, stretch: -1, fx: [['zSmall', 28, 7]] }),
      f(9, { eyes: 'sleepy', mouth: 'small', dy: 1, stretch: -1, fx: [['zSmall', 30, 4]] }),
      f(9, { eyes: 'sleepy', mouth: 'small', dy: 1, fx: [['zBig', 32, -1]] }),
      f(6, { eyes: 'sleepy', mouth: 'small', dy: 1 }),
    ],
    still: { eyes: 'sleepy', mouth: 'small', dy: 1, fx: [['zSmall', 28, 7]] },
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
      f(1, { ...BLANK_FACE, dy: -5, width: -1, fx: [['twinkle', -2, 12]] }),
      f(1, { ...BLANK_FACE, dy: -6, tail: 'swayR', fx: [['sparkle', -3, 10]] }),
      f(1, { ...BLANK_FACE, dy: -6, width: -1, fx: [['sparkle', -3, 10], ['twinkle', 33, 6]] }),
      f(3, { ...HAPPY, dy: -6, fx: [['sparkleBig', -5, 7], ['sparkle', 32, 5]] }),
      f(1, { ...HAPPY, dy: -3, stretch: 1, fx: [['sparkle', -4, 8], ['sparkleBig', 31, 3]] }),
      f(2, { ...HAPPY, stretch: -1, width: 1, fx: [['twinkle', -3, 9], ['sparkle', 33, 4]] }),
      f(5, { ...HAPPY, fx: [['twinkle', 34, 5]] }),
    ],
    still: { ...HAPPY, fx: [['sparkle', -3, 10], ['sparkle', 32, 5]] },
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
