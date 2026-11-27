// Exports the ghost for the Windows app and builds the review page.
//
//   node scripts/export_ghost.mjs
//
// Writes:
//   assets/ghost/sheets/<anim>_<layer>.png   one sheet per animation and layer
//   assets/ghost/sheets/expressions_<layer>.png
//   assets/ghost/ghost.json                  everything needed to play them
//   tools/ghost_review.html                  every animation playing, for review
//
// Sheets are plain RGBA PNGs: frames side by side, each FRAME_W x FRAME_H,
// transparent where there is nothing. The last frame of each sheet is the
// animation's still frame (for reduced motion). The body and the eyelids are
// drawn in key greys, not in a tone: the app colours them for the tone and the
// fill level, exactly as `paint()` in src/ghost/compose.ts does (see "fill" in
// ghost.json). Needs Node 23.6 or newer; no packages.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { BOX, BOX_X, BOX_Y, EXPRESSIONS, FRAME_H, FRAME_W } from '../src/ghost/art.ts'
import { FX_COLORS, REST, layers } from '../src/ghost/compose.ts'
import { ANIMATIONS, IDLE_VARIANTS, IDLE_VARIANT_MS, RESTLESS, TICK_MS, poseOf } from '../src/ghost/anims.ts'
import { BLUSH, EMPTY, EMPTY_SHADE, INK, INK_SOFT, TONES } from '../src/ghost/palette.ts'
import { REST_BOX } from '../src/ghost/sprite.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SHEETS = join(ROOT, 'assets', 'ghost', 'sheets')
const TOOLS = join(ROOT, 'tools')

/** Key colours for the parts the app colours itself. */
const KEYS = { base: '#808080', shade: '#404040', light: '#c0c0c0' }
const GLINT = '#ffffff'
const LAYERS = ['body', 'outline', 'face', 'fx'] // bottom to top

// ---------- an RGBA PNG writer ----------

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

function png(width, height, rgba) {
  const stride = width * 4 + 1
  const raw = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4)
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

function rgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
}

// ---------- one frame, layer by layer ----------

/** The colour of one cell in one layer of the sheets, or null. */
function sheetColor(layer, l, x, y) {
  if (layer === 'body') {
    const zone = l.body[y][x]
    return zone === 'o' ? KEYS.base : zone === 's' ? KEYS.shade : zone === 'l' ? KEYS.light : null
  }
  if (layer === 'outline') return l.outline[y][x] === '#' ? INK : l.outline[y][x] === 'h' ? INK_SOFT : null
  if (layer === 'face') {
    const f = l.face[y][x]
    return f === 'i' ? INK : f === 'w' ? GLINT : f === 'b' ? BLUSH : f === 's' ? KEYS.shade : null
  }
  const e = l.fx[y][x]
  return e === '.' ? null : FX_COLORS[e]
}

/** Writes one sheet per layer for these poses, frames left to right. */
function writeSheets(name, poses) {
  const all = poses.map((pose) => layers(pose))
  const width = FRAME_W * poses.length
  const files = {}
  for (const layer of LAYERS) {
    const rgba = Buffer.alloc(width * FRAME_H * 4)
    all.forEach((l, frame) => {
      for (let y = 0; y < FRAME_H; y++) {
        for (let x = 0; x < FRAME_W; x++) {
          const color = sheetColor(layer, l, x, y)
          if (!color) continue
          const i = (y * width + frame * FRAME_W + x) * 4
          rgba.set([...rgb(color), 255], i)
        }
      }
    })
    const file = `${name}_${layer}.png`
    writeFileSync(join(SHEETS, file), png(width, FRAME_H, rgba))
    files[layer] = `sheets/${file}`
  }
  return { files, spans: all.map((l) => l.span) }
}

// ---------- the review page's data: every frame as one string ----------

/** One letter per cell, top layer first: effects, face, outline, body. */
const FX_LETTER = { k: 'k', w: 'W', p: 'p', P: 'P', l: 'v', L: 'V', m: 'm', M: 'M', b: 'B' }
const FACE_LETTER = { i: 'i', w: 'w', b: 'b', s: 'S' }

function encode(pose) {
  const l = layers(pose)
  let cells = ''
  for (let y = 0; y < FRAME_H; y++) {
    for (let x = 0; x < FRAME_W; x++) {
      const e = l.fx[y][x]
      const f = l.face[y][x]
      cells +=
        e !== '.' ? FX_LETTER[e] : f !== '.' ? FACE_LETTER[f] : l.outline[y][x] === '#' ? '#' : l.outline[y][x] === 'h' ? 'H' : l.body[y][x]
    }
  }
  // Runs: the letter, how many, then a space. "." x 52 is ".52 ".
  let out = ''
  for (let i = 0; i < cells.length; ) {
    let run = 1
    while (cells[i + run] === cells[i]) run++
    out += `${cells[i]}${run} `
    i += run
  }
  return { cells: out.trimEnd(), span: l.span }
}

// ---------- write everything ----------

mkdirSync(SHEETS, { recursive: true })
mkdirSync(TOOLS, { recursive: true })

const json = {
  version: 1,
  about:
    "Akyu's ghost: sprite sheets and how to play them. Made by scripts/export_ghost.mjs in the akyuflow repo from src/ghost/*.ts; do not edit by hand.",
  fps: 12,
  tickMs: TICK_MS,
  frame: { width: FRAME_W, height: FRAME_H },
  box: { x: BOX_X, y: BOX_Y, size: BOX },
  restBox: REST_BOX,
  layers: LAYERS,
  keys: {
    body: KEYS,
    face: { ink: INK, glint: GLINT, blush: BLUSH, lid: KEYS.shade },
  },
  palette: { ink: INK, inkSoft: INK_SOFT, empty: EMPTY, emptyShade: EMPTY_SHADE, blush: BLUSH, glint: GLINT, tones: TONES, effects: FX_COLORS },
  outline: 'The outline sheet is drawn in ink, except the torn edge of the hem, which is in inkSoft so the bottom reads as soft cloth.',
  fill:
    "The body is a timer. For a fill level between 0 and 1 and a frame's span [top, bottom]: cut = top + round((1 - level) * (bottom - top + 1)). " +
    'In the body sheet and for the lid key in the face sheet: rows above the cut are empty (shade key -> emptyShade, the others -> empty); ' +
    "the cut row is the tone's light; rows below are the tone's base, shade or light for the base, shade and light keys.",
  overlays:
    'An overlay animation changes only some parts (listed in "changes") and plays on top of the running animation. ' +
    "To draw it, take the running frame and replace those parts with the overlay frame's: for eyes, use the overlay's face layer moved by the running frame's head offset " +
    '(dx + lean, dy - stretch); for the tail, the overlay frame\'s rows from 26 down. Each frame lists its full "pose" so you can also rebuild it exactly.',
  idleVariants: {
    intervalMs: IDLE_VARIANT_MS,
    choices: IDLE_VARIANTS,
    playOver: RESTLESS,
    note: "Every intervalMs (random between the two) pick a choice by weight and play it over the running animation. lookAtCursor means glanceL or glanceR, toward the pointer's side.",
  },
  talk: {
    note: "Pick talk's frame by voice level: the last frame whose level is at most the current level.",
    levels: ANIMATIONS.talk.levels,
    mouths: ANIMATIONS.talk.frames.map((frame) => frame.pose.mouth),
  },
  animations: {},
  expressions: {},
}

const review = { animations: {}, expressions: [], rest: encode(REST) }

for (const [name, anim] of Object.entries(ANIMATIONS)) {
  const poses = anim.frames.map((frame) => poseOf(frame))
  const still = { ...REST, ...anim.still }
  const { files, spans } = writeSheets(name, [...poses, still])
  json.animations[name] = {
    play: anim.play,
    overlay: anim.overlay,
    changes: anim.overlay ? [...new Set(anim.frames.flatMap((frame) => Object.keys(frame.pose)))] : undefined,
    sheets: files,
    frames: anim.frames.map((frame, i) => ({
      hold: frame.hold,
      ms: Math.round(frame.hold * TICK_MS),
      span: spans[i],
      pose: poses[i],
    })),
    stillFrame: poses.length,
    stillSpan: spans[poses.length],
    levels: 'levels' in anim ? anim.levels : undefined,
  }
  review.animations[name] = {
    play: anim.play,
    overlay: anim.overlay,
    levels: 'levels' in anim ? anim.levels : null,
    frames: anim.frames.map((frame, i) => ({ hold: frame.hold, ...encode(poses[i]) })),
    still: encode(still),
  }
}

const expressionPoses = Object.entries(EXPRESSIONS).map(([, face]) => ({ ...REST, ...face }))
const expressionSheets = writeSheets('expressions', expressionPoses)
json.expressions = {
  names: Object.keys(EXPRESSIONS),
  sheets: expressionSheets.files,
  spans: expressionSheets.spans,
}
review.expressions = Object.keys(EXPRESSIONS).map((name, i) => ({ name, ...encode(expressionPoses[i]) }))

writeFileSync(join(ROOT, 'assets', 'ghost', 'ghost.json'), `${JSON.stringify(json, null, 2)}\n`)

const page = (await import('./ghost_review_page.mjs')).reviewPage({
  data: review,
  palette: { ink: INK, inkSoft: INK_SOFT, empty: EMPTY, emptyShade: EMPTY_SHADE, blush: BLUSH, glint: GLINT, tones: TONES },
  fxColors: { k: FX_COLORS.k, W: FX_COLORS.w, p: FX_COLORS.p, P: FX_COLORS.P, v: FX_COLORS.l, V: FX_COLORS.L, m: FX_COLORS.m, M: FX_COLORS.M, B: FX_COLORS.b },
  frame: { width: FRAME_W, height: FRAME_H },
  tickMs: TICK_MS,
})
writeFileSync(join(TOOLS, 'ghost_review.html'), page)

console.log(`Wrote ${Object.keys(ANIMATIONS).length + 1} sheet sets, assets/ghost/ghost.json and tools/ghost_review.html`)
