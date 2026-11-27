// Renders the ghost's expressions and animations so they can be looked at
// and judged before they go on the site.
//
//   node scripts/render_ghost.mjs
//
// Writes to docs/ghost/renders:
//   expressions.png        the eight still expressions (see "Sheet layout" below)
//   <anim>_contact.png     every frame of one animation, then an onion skin
//   <anim>_<tone>.gif      the animation playing, 8x, one per tone
//
// Sheet layout: rows are mint full, mint half, mint empty, peach half, lilac
// half; under them the same frames at 1x and 2x, the sizes people really see.
//
// Needs Node 23.6 or newer (it imports the TypeScript sprite files directly).
// No packages: PNG and GIF are written by hand below.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'
import { EXPRESSIONS, FRAME_H, FRAME_W } from '../src/ghost/art.ts'
import { REST, layers, paint } from '../src/ghost/compose.ts'
import { ANIMATIONS, TICK_MS, poseOf } from '../src/ghost/anims.ts'

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'ghost', 'renders')
const BG = '#f4f3fb' // --mist
const PAPER = '#ffffff'
const SHEET_ROWS = [
  ['mint', 1],
  ['mint', 0.5],
  ['mint', 0],
  ['peach', 0.5],
  ['lilac', 0.5],
]
const SCALE = 6
const GIF_SCALE = 8
const GAP = 12

// ---------- colours ----------

function rgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
}

// ---------- PNG ----------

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

class Canvas {
  constructor(width, height, background = BG) {
    this.width = width
    this.height = height
    this.data = Buffer.alloc(width * height * 3)
    this.rect(0, 0, width, height, background)
  }

  rect(x, y, w, h, hex, alpha = 1) {
    const [r, g, b] = rgb(hex)
    for (let py = Math.max(0, y); py < Math.min(this.height, y + h); py++) {
      for (let px = Math.max(0, x); px < Math.min(this.width, x + w); px++) {
        const i = (py * this.width + px) * 3
        this.data[i] = Math.round(this.data[i] * (1 - alpha) + r * alpha)
        this.data[i + 1] = Math.round(this.data[i + 1] * (1 - alpha) + g * alpha)
        this.data[i + 2] = Math.round(this.data[i + 2] * (1 - alpha) + b * alpha)
      }
    }
  }

  /** Draws a painted grid with its (cx, cy) cell at (x, y), `unit` pixels per cell. */
  grid(grid, x, y, unit, crop) {
    for (let gy = crop.y0; gy <= crop.y1; gy++) {
      for (let gx = crop.x0; gx <= crop.x1; gx++) {
        const color = grid[gy][gx]
        if (color) this.rect(x + (gx - crop.x0) * unit, y + (gy - crop.y0) * unit, unit, unit, color)
      }
    }
  }

  png() {
    const stride = this.width * 3 + 1
    const raw = Buffer.alloc(stride * this.height)
    for (let y = 0; y < this.height; y++) {
      this.data.copy(raw, y * stride + 1, y * this.width * 3, (y + 1) * this.width * 3)
    }
    const header = Buffer.alloc(13)
    header.writeUInt32BE(this.width, 0)
    header.writeUInt32BE(this.height, 4)
    header[8] = 8 // bit depth
    header[9] = 2 // RGB
    return Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', header),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ])
  }
}

// ---------- GIF ----------

/** LZW for GIF image data, as in the GIF89a spec (the same scheme as omggif). */
function lzw(indices, minCodeSize) {
  const clear = 1 << minCodeSize
  const end = clear + 1
  let codeSize = minCodeSize + 1
  let next = end + 1
  let table = new Map()
  const bytes = []
  let buffer = 0
  let bits = 0
  const emit = (code) => {
    buffer |= code << bits
    bits += codeSize
    while (bits >= 8) {
      bytes.push(buffer & 0xff)
      buffer >>>= 8
      bits -= 8
    }
  }
  emit(clear)
  let prefix = indices[0]
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i]
    const key = (prefix << 8) | k
    const found = table.get(key)
    if (found !== undefined) {
      prefix = found
      continue
    }
    emit(prefix)
    if (next === 4096) {
      emit(clear)
      next = end + 1
      codeSize = minCodeSize + 1
      table = new Map()
    } else {
      if (next >= 1 << codeSize) codeSize++
      table.set(key, next++)
    }
    prefix = k
  }
  emit(prefix)
  emit(end)
  if (bits > 0) bytes.push(buffer & 0xff)
  return bytes
}

/** frames: [{ canvas, ms }], all the same size. */
function gif(frames) {
  const { width, height } = frames[0].canvas
  const palette = new Map()
  const indexed = frames.map(({ canvas }) => {
    const out = new Uint8Array(width * height)
    for (let i = 0; i < width * height; i++) {
      const key = (canvas.data[i * 3] << 16) | (canvas.data[i * 3 + 1] << 8) | canvas.data[i * 3 + 2]
      if (!palette.has(key)) palette.set(key, palette.size)
      out[i] = palette.get(key)
    }
    return out
  })
  if (palette.size > 256) throw new Error('too many colours for a GIF')
  let bitsNeeded = 1
  while (1 << bitsNeeded < palette.size) bitsNeeded++
  const tableBits = Math.max(1, bitsNeeded)
  const table = Buffer.alloc(3 * (1 << tableBits))
  for (const [key, i] of palette) {
    table[i * 3] = key >> 16
    table[i * 3 + 1] = (key >> 8) & 0xff
    table[i * 3 + 2] = key & 0xff
  }
  const parts = [Buffer.from('GIF89a', 'ascii')]
  const screen = Buffer.alloc(7)
  screen.writeUInt16LE(width, 0)
  screen.writeUInt16LE(height, 2)
  screen[4] = 0x80 | 0x70 | (tableBits - 1)
  parts.push(screen, table)
  parts.push(Buffer.from([0x21, 0xff, 0x0b, ...Buffer.from('NETSCAPE2.0', 'ascii'), 3, 1, 0, 0, 0]))
  const minCode = Math.max(2, tableBits)
  // GIF delays are in hundredths of a second; round the running total so the timing never drifts.
  let elapsed = 0
  frames.forEach(({ ms }, n) => {
    const start = Math.round(elapsed / 10)
    elapsed += ms
    const delay = Math.round(elapsed / 10) - start
    const control = Buffer.from([0x21, 0xf9, 4, 0x04, delay & 0xff, delay >> 8, 0, 0])
    const descriptor = Buffer.alloc(10)
    descriptor[0] = 0x2c
    descriptor.writeUInt16LE(width, 5)
    descriptor.writeUInt16LE(height, 7)
    const data = lzw(indexed[n], minCode)
    const blocks = []
    for (let i = 0; i < data.length; i += 255) {
      const piece = data.slice(i, i + 255)
      blocks.push(Buffer.from([piece.length, ...piece]))
    }
    parts.push(control, descriptor, Buffer.from([minCode]), ...blocks, Buffer.from([0]))
  })
  parts.push(Buffer.from([0x3b]))
  return Buffer.concat(parts)
}

// ---------- sheets ----------

/** The smallest box around every painted cell of these poses, plus a cell of margin. */
function cropOf(poses) {
  let x0 = FRAME_W
  let y0 = FRAME_H
  let x1 = 0
  let y1 = 0
  for (const pose of poses) {
    const grid = paint(layers(pose), 'mint', 1)
    grid.forEach((row, y) =>
      row.forEach((color, x) => {
        if (!color) return
        x0 = Math.min(x0, x)
        y0 = Math.min(y0, y)
        x1 = Math.max(x1, x)
        y1 = Math.max(y1, y)
      }),
    )
  }
  return { x0: Math.max(0, x0 - 1), y0: Math.max(0, y0 - 1), x1: Math.min(FRAME_W - 1, x1 + 1), y1: Math.min(FRAME_H - 1, y1 + 1) }
}

/** Frames across, tones and fill levels down, then 1x and 2x strips, then (optionally) an onion skin. */
function sheet(poses, onion) {
  const crop = cropOf(poses)
  const cw = (crop.x1 - crop.x0 + 1) * SCALE
  const ch = (crop.y1 - crop.y0 + 1) * SCALE
  const cols = poses.length + (onion ? 1 : 0)
  const smallW = (crop.x1 - crop.x0 + 1) * 3
  const smallH = (crop.y1 - crop.y0 + 1) * 3
  const width = GAP + cols * (cw + GAP)
  const height = GAP + SHEET_ROWS.length * (ch + GAP) + smallH + GAP
  const canvas = new Canvas(width, height)
  SHEET_ROWS.forEach(([tone, level], row) => {
    poses.forEach((pose, col) => {
      const x = GAP + col * (cw + GAP)
      const y = GAP + row * (ch + GAP)
      canvas.rect(x, y, cw, ch, PAPER)
      canvas.grid(paint(layers(pose), tone, level), x, y, SCALE, crop)
    })
  })
  // 1x and 2x, side by side under each frame.
  const y = GAP + SHEET_ROWS.length * (ch + GAP)
  poses.forEach((pose, col) => {
    const x = GAP + col * (cw + GAP)
    canvas.rect(x, y, cw, smallH, PAPER)
    const grid = paint(layers(pose), 'mint', 0.6)
    canvas.grid(grid, x + 4, y + Math.round((smallH - (crop.y1 - crop.y0 + 1)) / 2), 1, crop)
    canvas.grid(grid, x + smallW / 3 + 12, y + Math.round((smallH - (crop.y1 - crop.y0 + 1) * 2) / 2), 2, crop)
  })
  if (onion) {
    const x = GAP + poses.length * (cw + GAP)
    canvas.rect(x, GAP, cw, ch, PAPER)
    poses.forEach((pose, i) => {
      const t = poses.length === 1 ? 0 : i / (poses.length - 1)
      const color = `#${[59 + (239 - 59) * t, 130 + (68 - 130) * t, 246 + (68 - 246) * t]
        .map((v) => Math.round(v).toString(16).padStart(2, '0'))
        .join('')}`
      const l = layers(pose)
      for (let gy = crop.y0; gy <= crop.y1; gy++) {
        for (let gx = crop.x0; gx <= crop.x1; gx++) {
          const edge = l.outline[gy][gx] !== '.' || l.face[gy][gx] === 'i'
          if (edge) canvas.rect(x + (gx - crop.x0) * SCALE, GAP + (gy - crop.y0) * SCALE, SCALE, SCALE, color, 0.45)
        }
      }
    })
  }
  return canvas
}

/** One animation as timed poses, the way it would play on the site. */
function timeline(anim) {
  const steps = anim.frames.map((frame) => ({ pose: poseOf(frame), ms: frame.hold * TICK_MS }))
  if (anim.play === 'loop') return steps
  if (anim.play === 'select') {
    // A made-up voice: the frame for each level, the way the site will pick it.
    const voice = [0, 0.2, 0.5, 0.3, 0.8, 0.45, 0.1, 0.6, 0.9, 0.35, 0.05, 0, 0, 0.25, 0.55, 0.75, 0.4, 0]
    return voice.map((level) => {
      const index = anim.levels.findLastIndex((min) => level >= min)
      return { pose: poseOf(anim.frames[index]), ms: 2 * TICK_MS }
    })
  }
  const rest = { pose: REST, ms: 12 * TICK_MS }
  // Peeking starts and ends out of sight, so its preview has no resting ghost around it.
  if (anim === ANIMATIONS.peeking) return steps
  if (anim.play === 'once') return [rest, ...steps, rest]
  // 'hold': there and back, as the site will play it.
  const back = [...steps].reverse().slice(1)
  return [rest, ...steps, { ...steps.at(-1), ms: 12 * TICK_MS }, ...back, rest]
}

function frameCanvas(pose, tone, level) {
  const canvas = new Canvas(FRAME_W * GIF_SCALE, FRAME_H * GIF_SCALE)
  canvas.grid(paint(layers(pose), tone, level), 0, 0, GIF_SCALE, { x0: 0, y0: 0, x1: FRAME_W - 1, y1: FRAME_H - 1 })
  return canvas
}

// ---------- write everything ----------

mkdirSync(OUT, { recursive: true })

const expressionPoses = Object.values(EXPRESSIONS).map((e) => ({ ...REST, ...e }))
writeFileSync(join(OUT, 'expressions.png'), sheet(expressionPoses, false).png())

// expressions_actual.png: the expressions at 1x (top) and 2x (bottom), with no scaling at all.
{
  const crop = cropOf(expressionPoses)
  const w = crop.x1 - crop.x0 + 1
  const h = crop.y1 - crop.y0 + 1
  const canvas = new Canvas(8 + expressionPoses.length * (w * 2 + 8), 8 + h + 8 + h * 2 + 8, PAPER)
  expressionPoses.forEach((pose, i) => {
    const grid = paint(layers(pose), 'mint', 0.6)
    canvas.grid(grid, 8 + i * (w * 2 + 8), 8, 1, crop)
    canvas.grid(grid, 8 + i * (w * 2 + 8), 16 + h, 2, crop)
  })
  writeFileSync(join(OUT, 'expressions_actual.png'), canvas.png())
}

// overview.png: every animation as one row of frames (mint, 60% full), at 4x, in the order of ANIMATIONS.
{
  const unit = 4
  const anims = Object.values(ANIMATIONS)
  const most = Math.max(...anims.map((a) => a.frames.length))
  const cell = FRAME_W * unit
  const canvas = new Canvas(GAP + most * (cell + 4), GAP + anims.length * (FRAME_H * unit + 4))
  const whole = { x0: 0, y0: 0, x1: FRAME_W - 1, y1: FRAME_H - 1 }
  anims.forEach((anim, row) => {
    anim.frames.forEach((frame, col) => {
      const x = GAP + col * (cell + 4)
      const y = GAP + row * (FRAME_H * unit + 4)
      canvas.rect(x, y, cell, FRAME_H * unit, PAPER)
      canvas.grid(paint(layers(poseOf(frame)), 'mint', 0.6), x, y, unit, whole)
    })
  })
  writeFileSync(join(OUT, 'overview.png'), canvas.png())
}

// stills.png: each animation's reduced-motion frame, in the order of ANIMATIONS.
{
  const stills = Object.values(ANIMATIONS).map((anim) => ({ ...REST, ...anim.still }))
  writeFileSync(join(OUT, 'stills.png'), sheet(stills, false).png())
}

for (const [name, anim] of Object.entries(ANIMATIONS)) {
  const poses = anim.frames.map((frame) => poseOf(frame))
  writeFileSync(join(OUT, `${name}_contact.png`), sheet(poses, true).png())
  for (const tone of ['mint', 'peach', 'lilac']) {
    const frames = timeline(anim).map(({ pose, ms }) => ({ canvas: frameCanvas(pose, tone, 0.6), ms }))
    writeFileSync(join(OUT, `${name}_${tone}.gif`), gif(frames))
  }
}

console.log(`Wrote renders for ${Object.keys(ANIMATIONS).length} animations to ${OUT}`)
