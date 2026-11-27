/**
 * Akyu's art, drawn as text. Every picture of the ghost is put together from
 * these grids by `compose.ts`, so the outline, palette and proportions are the
 * same on every frame. Nothing here knows about colours: letters name a part
 * and `compose.ts` turns them into the tone's colours and the fill level.
 *
 * The ghost is small on purpose (20 x 21 pixels) with big eyes, so it reads as
 * tiny and cute. It lives in a 32 x 32 box, which sits inside a bigger frame
 * (FRAME_W x FRAME_H) so there is room to float, hop and show effects.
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
 * The body, rows 0 to 25 of the box: a dome (top at row 9) that runs straight
 * into the sides (columns 6 and 25), like a sheet over something round. The
 * torn hem below it (rows 26 to 29) is in TAILS so it can flutter.
 *
 *   '#' outline   'o' body   's' shade   'l' highlight   '.' nothing
 *
 * Light comes from the top left: a highlight inside the dome's top-left curve,
 * a shade band down the right side, and two short fold lines running up from
 * the tears in the hem.
 */
export const BODY = [
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '................................',
  '.............######.............',
  '...........##lloooo##...........',
  '.........##lloooooooo##.........',
  '........#llooooooooooos#........',
  '.......#llooooooooooooss#.......',
  '.......#loooooooooooooss#.......',
  '......#loooooooooooooooss#......',
  '......#loooooooooooooooss#......',
  '......#ooooooooooooooooss#......',
  '......#ooooooooooooooooss#......',
  '......#ooooooooooooooooss#......',
  '......#ooooooooooooooooss#......',
  '......#ooooooooooooooooss#......',
  '......#ooooooooooooooooss#......',
  '......#oooooooooosoooooss#......',
  '......#ooooosoooosoooooss#......',
  '......#ooooosoooosoooooss#......',
] as const

/**
 * The torn hem, rows 26 to 29, in each of its poses. It is cloth ripped into
 * three points of different lengths with flat 2-pixel tips; the torn edge is
 * outlined in the softer ink ('h'), so the bottom reads as thin cloth rather
 * than a hard cut. 'still' hangs as drawn, 'swayL' and 'swayR' move every tip a
 * column, and the ripples move the outer points opposite ways.
 *
 *   '#' outline   'h' soft outline   'o' body   's' shade   '.' nothing
 */
export const TAIL_TOP = 26
export const TAILS = {
  still: [
    '......#ooooshsooshsooooss#......',
    '......#soosh.hssh.hsooshh#......',
    '.......hssh...hh...hssh.........',
    '........hh..........hh..........',
  ],
  swayL: [
    '......#oooshsooshsoooosss#......',
    '......#oosh.hssh.hsooshhh#......',
    '......#ssh...hh...hssh..........',
    '.......hh..........hh...........',
  ],
  swayR: [
    '......#sooooshsooshsoooss#......',
    '......#hsoosh.hssh.hsoosh#......',
    '........hssh...hh...hssh........',
    '.........hh..........hh.........',
  ],
  rippleA: [
    '......#oooshhsooshhsoooss#......',
    '......#oosh..hssh..hsoosh#......',
    '......#ssh....hh....hssh........',
    '.......hh............hh.........',
  ],
  rippleB: [
    '......#soooossoossoooosss#......',
    '......#hsooshhsshhsooshhh#......',
    '........hssh..hh..hssh..........',
    '.........hh........hh...........',
  ],
} as const

export type TailName = keyof typeof TAILS

/**
 * Rows of the box above this one move with the head when the ghost leans;
 * the rest stays put, so the hem follows a beat later. Rows 15 to 25 are the
 * same width, so the step this makes in each side is a clean one-pixel stair.
 */
export const LEAN_ROW = 24

/**
 * Squash and stretch: rows of the body above this one rise (stretch) or sink
 * (squash) while the hem stays on its line. Rows 15 to 25 are all the same,
 * so the body grows by repeating this row and shrinks by dropping up to two
 * rows above it. The outline never breaks and the face, which ends on row 22,
 * rides with the head.
 */
export const LIFT_ROW = 24

/**
 * Rows above this one make the top of the head. Tilting moves them one pixel
 * sideways: the little ear-like perk of a ghost that is listening. Rows 13 and
 * 14 have the same width, so the outline stays whole either way.
 */
export const TILT_ROW = 14

/**
 * The narrow side view for the spin: these columns are left out. They are
 * inside the body on every row, and the hem is the same height on both sides
 * of them, so the outline stays whole.
 */
export const SIDE_DROP = [14, 17] as const

/** Widening repeats columns WIDE_SPLIT and WIDE_SPLIT + 1: the middle of the face and of the hem. */
export const WIDE_SPLIT = 15
export const WIDE_SPLIT_TAIL = 15

// ---------- arms ----------

/**
 * Small stubby arms, drawn on the right side with their top left at (x, y)
 * in the box. They grow out of the side (column 25, rows 20 to 22). An 'o' on
 * the body's own outline column opens the side. The left arm is the mirror
 * image about ARM_MIRROR, the middle of the body (columns 6 and 25).
 */
export const ARM_MIRROR = 31

export const ARMS = {
  out: {
    x: 25,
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
    x: 25,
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
    x: 25,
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
 * Eyes, 14 x 7, drawn with their top left at box (9, 13). Rows 0-1 are for
 * brows. Each eye is 3 pixels wide and 4 tall with a 2-pixel glint at its
 * top left (the light's side, on both eyes); row 6 is spare. At rest they sit
 * at columns 1-3 and 10-12, rows 2-5: box columns 10-12 and 19-21, rows 15-18.
 *
 *   'i' ink   'w' glint   's' eyelid (the body's shade)   '.' nothing
 */
export const EYES_X = 9
export const EYES_Y = 13

export const EYES = {
  open: [
    '..............',
    '..............',
    '.wii......wii.',
    '.wii......wii.',
    '.iii......iii.',
    '.iii......iii.',
    '..............',
  ],
  half: [
    '..............',
    '..............',
    '.sss......sss.',
    '.sss......sss.',
    '.iii......iii.',
    '.iii......iii.',
    '..............',
  ],
  shut: [
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '.iii......iii.',
    '..............',
  ],
  happy: [
    '..............',
    '..............',
    '..............',
    '.iii......iii.',
    'i...i....i...i',
    '..............',
    '..............',
  ],
  focused: [
    '..............',
    'iiii......iiii',
    '..............',
    '.wii......wii.',
    '.iii......iii.',
    '.iii......iii.',
    '..............',
  ],
  sleepy: [
    '..............',
    '..............',
    '..............',
    '..............',
    'i...i....i...i',
    '.iii......iii.',
    '..............',
  ],
  surprised: [
    '..............',
    '.wii......wii.',
    '.wii......wii.',
    '.iii......iii.',
    '.iii......iii.',
    '.iii......iii.',
    '..............',
  ],
  sad: [
    '...i......i...',
    '.ii........ii.',
    '.sii......iis.',
    '.iii......iii.',
    '.iii......iii.',
    '.iii......iii.',
    '..............',
  ],
  sadSoft: [
    '..............',
    '..............',
    '.sii......iis.',
    '.iii......iii.',
    '.iii......iii.',
    '.iii......iii.',
    '..............',
  ],
  none: [
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
  ],
  angry: [
    '.i..........i.',
    '..ii......ii..',
    '.wis......sii.',
    '.iii......iii.',
    '.iii......iii.',
    '.iii......iii.',
    '..............',
  ],
  curious: [
    '..............',
    '..........wii.',
    '.wii......wii.',
    '.wii......iii.',
    '.iii......iii.',
    '.iii......iii.',
    '..............',
  ],
} as const

export type EyesName = keyof typeof EYES

/** Mouths, 6 x 3, drawn with their top left at box (13, 20), just under the eyes. 'b' is blush pink. */
export const MOUTH_X = 13
export const MOUTH_Y = 20

export const MOUTHS = {
  none: ['......', '......', '......'],
  smile: ['.i..i.', '..ii..', '......'],
  open: ['.iiii.', '.ibbi.', '..ii..'],
  flat: ['..ii..', '......', '......'],
  o: ['..ii..', '..ii..', '......'],
  frown: ['..ii..', '.i..i.', '......'],
  small: ['..ii..', '......', '......'],
  // The four talking shapes, picked by how loud the voice is.
  talkSmall: ['.iiii.', '..ii..', '......'],
  talkWide: ['iiiiii', 'ibbbbi', '.iiii.'],
} as const

export type MouthName = keyof typeof MOUTHS

/** Blush, one row, drawn with its left end at box (8, 20): beside the mouth, just outside the eyes. */
export const BLUSH_X = 8
export const BLUSH_Y = 20
export const BLUSH_ROW = 'bb............bb'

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
 * sprite would be shrunk to mush. Same build: dome, straight sides, torn hem
 * with a soft edge, highlight top left, shade on the right, 2 x 3 eyes.
 *
 *   '#' outline   'h' soft outline   'o' body   's' shade   'l' highlight
 *   'i' eye or mouth   'w' glint   'b' blush
 */
export const ICON_16 = [
  '................',
  '................',
  '.....######.....',
  '...##looooo##...',
  '..#olooooooos#..',
  '..#loooooooos#..',
  '..#owioooowis#..',
  '..#oiiooooiis#..',
  '..#oiiooooiis#..',
  '..#boooiiooob#..',
  '..#ooooooooos#..',
  '..#ooooooooos#..',
  '..#ooohoohoos#..',
  '...hoh.hh.hoh...',
  '....h......h....',
  '................',
] as const
