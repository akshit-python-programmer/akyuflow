/**
 * Akyu's art, drawn as text. Every picture of the ghost is put together from
 * these grids by `compose.ts`, so the outline, palette and proportions are the
 * same on every frame. Nothing here knows about colours: letters name a part
 * and `compose.ts` turns them into the tone's colours and the fill level.
 *
 * The ghost lives in a 32 x 32 box. The box sits inside a bigger frame (see
 * FRAME_W / FRAME_H) so there is room to float, hop and show effects.
 */

/** Size of the ghost's own box, in sprite pixels. */
export const BOX = 32

/**
 * Size of one frame of animation and where the ghost's box sits in it.
 * The spare rows above are for hops and effects, the spare columns for
 * leaning and for effects at the sides.
 */
export const FRAME_W = 48
export const FRAME_H = 48
export const BOX_X = 8
export const BOX_Y = 12

/**
 * The body, rows 0 to 25 of the box, drawn after the reference sheet: a round
 * head that bulges a pixel past the body, a waist that tucks in on the right,
 * and (below, in TAIL_UPPER and WISPS) a tail that sweeps down and to the left
 * in three wisps, so the ghost seems to drift to the right.
 *
 *   '#' outline   'o' body   's' shade   'l' highlight   '.' nothing
 *
 * Light comes from the top left: a broad highlight hugging the top-left curve
 * of the head, and a shade band down the right side and on the undersides of
 * the wisps. The ghost is 29 x 25, a little wider than tall like the reference, and
 * stands on the bottom of the box.
 */
export const BODY = [
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '............#########...........',
  '.........###llloooooo###........',
  '.......##llllooooooooooos#......',
  '......#ollloooooooooooooos#.....',
  '.....#ollloooooooooooooooos#....',
  '....#ollooooooooooooooooooss#...',
  '....#lllooooooooooooooooooss#...',
  '...#ollooooooooooooooooooooss#..',
  '...#oloooooooooooooooooooooss#..',
  '...#oloooooooooooooooooooooss#..',
  '...#oooooooooooooooooooooooss#..',
  '...#oooooooooooooooooooooooss#..',
  '...#oooooooooooooooooooooooss#..',
  '...#ooooooooooooooooooooooss#...',
  '...#oooooooooooooooooooooss#....',
  '...#oooooooooooooooooooooss#....',
  '...#oooooooooooooooooooooss#....',
  '...#ooooooooooooooooooooss#.....',
  '..#oooooooooooooooooooooss#.....',
  '..#ooooooooooooooooooooss#......',
] as const

/** First row of the tail. Rows 26 to 28 are the same in every tail pose. */
export const TAIL_TOP = 26
export const TAIL_UPPER = [
  '..#oooooooooooooooooooss#.......',
  '.#ooooooos#oooooos#ooos#........',
  '.#oooooss#.#oooss#.#os#.........',
] as const

/**
 * The bottom two rows (29 and 30) of each of the three wisps, which start at
 * these columns. 'N' hangs as drawn, 'L' swings the tip a pixel left, 'R' a
 * pixel right. Only these rows move, so the creases between wisps stay clean.
 */
export const WISP_STARTS = [0, 9, 18] as const
export const WISPS = [
  {
    N: ['.#ooosss#', '..######.'],
    L: ['#ooosss##', '.######..'],
    R: ['..#oosss#', '...#####.'],
  },
  {
    N: ['..#ooss#.', '...####..'],
    L: ['..#oss##.', '..####...'],
    R: ['...#osss#', '....####.'],
  },
  {
    N: ['..##..........', '..............'],
    L: ['.###..........', '..............'],
    R: ['..###.........', '..............'],
  },
] as const

export type WispPose = 'N' | 'L' | 'R'

/** The tail's poses: one shape for each wisp, left to right. */
export const TAILS = {
  still: ['N', 'N', 'N'],
  swayL: ['L', 'L', 'L'],
  swayR: ['R', 'R', 'R'],
  rippleA: ['L', 'N', 'R'],
  rippleB: ['R', 'N', 'L'],
} as const satisfies Record<string, readonly [WispPose, WispPose, WispPose]>

export type TailName = keyof typeof TAILS

/**
 * Rows of the box above this one move with the head when the ghost leans;
 * the rest stays put, so the tail follows a beat later. Rows 20 to 22 are the
 * same width, so the step this makes in each side is a clean one-pixel stair.
 */
export const LEAN_ROW = 22

/**
 * Squash and stretch: rows of the body above this one rise (stretch) or sink
 * (squash) while the tail stays on its line. Rows 20 to 22 have the same
 * edges, so the body grows by repeating this row and shrinks by dropping up to
 * two rows above it. The outline never breaks and the face, which ends on row
 * 20, rides with the head.
 */
export const LIFT_ROW = 22

/**
 * Rows above this one make the top of the head. Tilting moves them one pixel
 * sideways: the little ear-like perk of a ghost that is listening. Rows 11 and
 * 12 have the same edges, so the outline stays whole either way, and the
 * eyes start on row 14, so they stay put.
 */
export const TILT_ROW = 12

/**
 * Widening for squashes, and the narrow side view for the spin.
 * Wide: the left half moves out one pixel, the right half the other way, and
 * the two middle columns are repeated to fill the gap (so the face widens too).
 * Side: these middle columns are left out.
 */
export const SIDE_DROP = [12, 20] as const

/** Widening repeats columns WIDE_SPLIT and WIDE_SPLIT + 1: the middle of the face (eyes at 12-13 and 20-21). */
export const WIDE_SPLIT = 16
/** In the tail the split is here instead: inside the middle wisp in every tail pose. */
export const WIDE_SPLIT_TAIL = 13

// ---------- arms ----------

/**
 * Small stubby arms, drawn on the right side with their top left at (x, y)
 * in the box. They grow out of the waist (column 27, rows 20 to 22), under
 * the head's bulge. An 'o' on the body's own outline column opens the side.
 * The left arm is the mirror image about ARM_MIRROR, the middle of the waist
 * (columns 3 and 27).
 */
export const ARM_MIRROR = 30

export const ARMS = {
  out: {
    x: 27,
    y: 19,
    rows: [
      '.###.',
      'oooo#',
      'ooss#',
      '.###.',
    ],
  },
  /** Raised for a wave: a short forearm out to the side and a mitten hand held up. */
  up: {
    x: 27,
    y: 16,
    rows: [
      '.....##.',
      '....#oo#',
      '....#os#',
      '.###oos#',
      'ooooos#.',
      'oosss#..',
      '.####...',
    ],
  },
  point: {
    x: 27,
    y: 19,
    rows: [
      '.#####.',
      'oooooo#',
      'ooooss#',
      '.#####.',
    ],
  },
} as const

export type ArmName = keyof typeof ARMS | 'none'

// ---------- effects ----------

/**
 * Little things drawn around the ghost: thinking dots, sleepy z's, sparkles
 * and confetti. Letters are colours from the site's palette:
 *
 *   'k' ink-soft   'p' peach   'P' deep peach   'l' lilac   'L' deep lilac
 *   'm' mint       'M' deep mint   'b' blush    'w' white
 */
export const FX = {
  dot: ['kk', 'kk'],
  speck: ['k'],
  zSmall: ['kkk', '.k.', 'kkk'],
  zBig: ['kkkk', '..k.', '.k..', 'kkkk'],
  sparkle: ['.P.', 'PpP', '.P.'],
  sparkleBig: ['..P..', '..P..', 'PPpPP', '..P..', '..P..'],
  twinkle: ['P'],
  confettiMint: ['M', 'M'],
  confettiPeach: ['PP'],
  confettiLilac: ['L', 'L'],
  confettiBlush: ['bb'],
} as const

export type FxName = keyof typeof FX

// ---------- the face ----------

/**
 * Eyes, 12 x 6, drawn with their top left at box (11, 12). Rows 0-1 are for
 * brows. Each eye is 2 pixels wide and 4 tall; at rest they sit at columns
 * 1-2 and 9-10, rows 2-5, which is box columns 12-13 and 20-21, rows 14-17:
 * close together, in the middle of the round head, a touch right of centre
 * because the ghost drifts that way.
 *
 *   'i' ink   'w' glint   's' eyelid (the body's shade)   '.' nothing
 */
export const EYES_X = 11
export const EYES_Y = 12

export const EYES = {
  open: [
    '............',
    '............',
    '.wi......wi.',
    '.ii......ii.',
    '.ii......ii.',
    '.ii......ii.',
  ],
  half: [
    '............',
    '............',
    '.ss......ss.',
    '.ss......ss.',
    '.ii......ii.',
    '.ii......ii.',
  ],
  shut: [
    '............',
    '............',
    '............',
    '............',
    '............',
    '.ii......ii.',
  ],
  happy: [
    '............',
    '............',
    '............',
    '.ii......ii.',
    'i..i....i..i',
    '............',
  ],
  focused: [
    '............',
    'iii......iii',
    '............',
    '.wi......wi.',
    '.ii......ii.',
    '.ii......ii.',
  ],
  sleepy: [
    '............',
    '............',
    '............',
    '............',
    'i..i....i..i',
    '.ii......ii.',
  ],
  surprised: [
    '............',
    '.wi......wi.',
    '.ii......ii.',
    '.ii......ii.',
    '.ii......ii.',
    '.ii......ii.',
  ],
  sad: [
    '..i......i..',
    '.i........i.',
    '.si......is.',
    '.ii......ii.',
    '.ii......ii.',
    '.ii......ii.',
  ],
  curious: [
    '............',
    '.........wi.',
    '.........ii.',
    '.wi......ii.',
    '.ii......ii.',
    '.ii......ii.',
  ],
  sadSoft: [
    '............',
    '............',
    '.si......is.',
    '.ii......ii.',
    '.ii......ii.',
    '.ii......ii.',
  ],
  none: [
    '............',
    '............',
    '............',
    '............',
    '............',
    '............',
  ],
  angry: [
    '.i........i.',
    '..i......i..',
    '.is......si.',
    '.ii......ii.',
    '.ii......ii.',
    '.ii......ii.',
  ],
} as const

export type EyesName = keyof typeof EYES

/** Mouths, 6 x 3, drawn with their top left at box (14, 18), between and just under the eyes. 'b' is blush pink. */
export const MOUTH_X = 14
export const MOUTH_Y = 18

export const MOUTHS = {
  none: ['......', '......', '......'],
  smile: ['.i..i.', '..ii..', '......'],
  open: ['.iiii.', '.ibbi.', '..ii..'],
  flat: ['..ii..', '......', '......'],
  o: ['..ii..', '..ii..', '......'],
  frown: ['..ii..', '.i..i.', '......'],
  small: ['...i..', '......', '......'],
  // The four talking shapes, picked by how loud the voice is.
  talkSmall: ['.iiii.', '..ii..', '......'],
  talkWide: ['iiiiii', 'ibbbbi', '.iiii.'],
} as const

export type MouthName = keyof typeof MOUTHS

/** Blush, one row, drawn with its left end at box (8, 18): under the eyes, a little outside them. */
export const BLUSH_X = 8
export const BLUSH_Y = 18
export const BLUSH_ROW = 'bbb............bbb'

/** The eight still expressions: which eyes, which mouth, blush or not. */
export const EXPRESSIONS = {
  neutral: { eyes: 'open', mouth: 'smile', blush: true },
  happy: { eyes: 'happy', mouth: 'open', blush: true },
  focused: { eyes: 'focused', mouth: 'flat', blush: true },
  sleepy: { eyes: 'sleepy', mouth: 'small', blush: true },
  surprised: { eyes: 'surprised', mouth: 'o', blush: true },
  sad: { eyes: 'sad', mouth: 'frown', blush: true },
  curious: { eyes: 'curious', mouth: 'small', blush: true },
  angry: { eyes: 'angry', mouth: 'flat', blush: true },
} as const satisfies Record<string, { eyes: EyesName; mouth: MouthName; blush: boolean }>

export type ExpressionName = keyof typeof EXPRESSIONS

// ---------- the favicon ----------

/**
 * The ghost redrawn by hand at 16 x 16 for the browser tab, where the full
 * sprite would be shrunk to mush. Same build: round head, tucked waist, three
 * wisps sweeping left, highlight top left, shade on the right.
 *
 *   '#' outline   'o' body   's' shade   'l' highlight   'i' eye or mouth   'b' blush
 */
export const ICON_16 = [
  '................',
  '.....######.....',
  '...##lloooo##...',
  '..#llooooooos#..',
  '.#llooooooooss#.',
  '.#loooooooooss#.',
  '.#ooooiooiooss#.',
  '.#ooooiooiooss#.',
  '.#oobooiioobss#.',
  '.#oooooooooss#..',
  '.#ooooooooss#...',
  '#oooooooooss#...',
  '#ooos#oos#os#...',
  '.#ss#.#s#.##....',
  '..##...#........',
  '................',
] as const
