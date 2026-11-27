// The page behind tools/ghost_review.html, written by scripts/export_ghost.mjs.
//
// One self-contained HTML file: the frames are inside it, so it opens straight
// from disk (double-click) with no server. Every animation plays in all three
// tones; there is a fill slider, a speed and size toggle, a reduced-motion
// switch, and a "redo" box and note per animation that export as JSON.

/** Puts JSON inside a <script> tag safely. */
function embed(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

export function reviewPage({ data, palette, fxColors, frame, tickMs }) {
  const settings = { palette, fxColors, frame, tickMs }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Akyu ghost review</title>
<style>
  :root { --ink: #1e1b4b; --ink-soft: #57547f; --mist: #f4f3fb; --line: #dcd9ef; --mint: #5fe3c0; --peach: #ffb58c; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--mist); color: var(--ink); font: 15px/1.45 system-ui, sans-serif; }
  header { position: sticky; top: 0; z-index: 2; background: var(--mist); border-bottom: 2px solid var(--ink); padding: 12px 20px; display: flex; flex-wrap: wrap; gap: 10px 24px; align-items: center; }
  h1 { font-size: 18px; margin: 0 12px 0 0; }
  .group { display: flex; gap: 6px; align-items: center; }
  .group > span { color: var(--ink-soft); font-size: 13px; }
  button, .pick label { font: inherit; border: 2px solid var(--ink); background: #fff; color: var(--ink); padding: 3px 10px; cursor: pointer; box-shadow: 2px 2px 0 var(--ink); }
  .pick input { position: absolute; opacity: 0; pointer-events: none; }
  .pick input:checked + label { background: var(--mint); }
  .pick input:focus-visible + label, button:focus-visible { outline: 3px solid var(--peach); outline-offset: 2px; }
  button:active { translate: 1px 1px; box-shadow: 1px 1px 0 var(--ink); }
  input[type=range] { accent-color: var(--ink); width: 160px; }
  main { padding: 20px; display: grid; gap: 20px; grid-template-columns: repeat(auto-fill, minmax(520px, 1fr)); }
  .card { background: #fff; border: 2px solid var(--ink); box-shadow: 4px 4px 0 var(--ink); padding: 14px 16px; }
  .card[data-redo=true] { box-shadow: 4px 4px 0 var(--peach); border-color: #f5935f; }
  .card h2 { font-size: 16px; margin: 0; }
  .meta { color: var(--ink-soft); font-size: 13px; margin: 2px 0 10px; }
  .stage { display: flex; gap: 12px; flex-wrap: wrap; align-items: flex-end; }
  canvas { image-rendering: pixelated; background: var(--mist); border: 1px solid var(--line); }
  .card.wide { grid-column: 1 / -1; }
  .faces { display: grid; gap: 10px; justify-content: start; overflow-x: auto; }
  .faces figure { margin: 0; text-align: center; font-size: 12px; color: var(--ink-soft); }
  .notes { display: grid; gap: 6px; margin-top: 10px; }
  .notes textarea { font: inherit; border: 2px solid var(--ink); padding: 6px 8px; min-height: 52px; resize: vertical; }
  .notes label { display: flex; gap: 6px; align-items: center; font-weight: 600; }
  .count { font-weight: 600; }
</style>
</head>
<body>
<header>
  <h1>Akyu ghost review</h1>
  <div class="group"><span>Fill</span><input id="fill" type="range" min="0" max="1" step="0.05" value="0.6" /><output id="fill-value">0.60</output></div>
  <div class="group pick" id="speed"><span>Speed</span></div>
  <div class="group pick" id="size"><span>Size</span></div>
  <div class="group"><label><input id="calm" type="checkbox" /> Reduced motion (still frames)</label></div>
  <div class="group"><span class="count" id="count">0 to redo</span><button id="export" type="button">Export notes (JSON)</button><button id="clear" type="button">Clear notes</button></div>
</header>
<main id="cards"></main>
<script type="application/json" id="ghost-data">${embed(data)}</script>
<script type="application/json" id="ghost-settings">${embed(settings)}</script>
<script>
(function () {
  var data = JSON.parse(document.getElementById('ghost-data').textContent)
  var settings = JSON.parse(document.getElementById('ghost-settings').textContent)
  var W = settings.frame.width
  var H = settings.frame.height
  var P = settings.palette
  var TONES = ['mint', 'peach', 'lilac']
  var STORE = 'akyu-ghost-review-v1'
  var notes = JSON.parse(localStorage.getItem(STORE) || '{}')
  var state = { fill: 0.6, speed: 1, size: 4, calm: false }

  // ---- frames ----

  function decode(encoded) {
    var cells = []
    encoded.cells.split(' ').forEach(function (run) {
      var letter = run[0]
      var count = parseInt(run.slice(1), 10)
      for (var i = 0; i < count; i++) cells.push(letter)
    })
    return { cells: cells, span: encoded.span }
  }

  function bodyColor(zone, y, cut, tone) {
    var t = P.tones[tone]
    if (y < cut) return zone === 's' ? P.emptyShade : P.empty
    if (y === cut) return t.light
    if (zone === 's') return t.shade
    if (zone === 'l') return t.light
    return t.base
  }

  // The same colouring as paint() in src/ghost/compose.ts.
  function colorOf(letter, y, cut, tone) {
    if (letter === '.') return null
    if (letter === '#' || letter === 'i') return P.ink
    if (letter === 'H') return P.inkSoft
    if (letter === 'w') return P.glint
    if (letter === 'b') return P.blush
    if (letter === 'S') return bodyColor('s', y, cut, tone)
    if (letter === 'o' || letter === 's' || letter === 'l') return bodyColor(letter, y, cut, tone)
    return settings.fxColors[letter] || P.ink
  }

  function cropOf(frames) {
    var x0 = W, y0 = H, x1 = 0, y1 = 0
    frames.forEach(function (f) {
      for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
        if (f.cells[y * W + x] === '.') continue
        if (x < x0) x0 = x
        if (y < y0) y0 = y
        if (x > x1) x1 = x
        if (y > y1) y1 = y
      }
    })
    return { x0: Math.max(0, x0 - 1), y0: Math.max(0, y0 - 1), x1: Math.min(W - 1, x1 + 1), y1: Math.min(H - 1, y1 + 1) }
  }

  function draw(canvas, frame, tone, crop) {
    var scale = state.size
    var w = (crop.x1 - crop.x0 + 1) * scale
    var h = (crop.y1 - crop.y0 + 1) * scale
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    var ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, w, h)
    var cut = frame.span[0] + Math.round((1 - state.fill) * (frame.span[1] - frame.span[0] + 1))
    for (var y = crop.y0; y <= crop.y1; y++) for (var x = crop.x0; x <= crop.x1; x++) {
      var color = colorOf(frame.cells[y * W + x], y, cut, tone)
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect((x - crop.x0) * scale, (y - crop.y0) * scale, scale, scale)
    }
  }

  // ---- timelines: how each animation plays on the site ----

  var rest = decode(data.rest)
  var VOICE = [0, 0.2, 0.5, 0.3, 0.8, 0.45, 0.1, 0.6, 0.9, 0.35, 0.05, 0, 0, 0.25, 0.55, 0.75, 0.4, 0]

  function timeline(name, anim, frames) {
    var steps = frames.map(function (f, i) { return { frame: f, ticks: anim.frames[i].hold } })
    if (anim.play === 'loop') return steps
    if (anim.play === 'select') {
      return VOICE.map(function (level) {
        var index = 0
        anim.levels.forEach(function (min, i) { if (level >= min) index = i })
        return { frame: frames[index], ticks: 2 }
      })
    }
    if (name === 'peeking') return steps
    var pause = { frame: rest, ticks: 12 }
    if (anim.play === 'once') return [pause].concat(steps, [pause])
    var back = steps.slice(0, -1).reverse()
    return [pause].concat(steps, [{ frame: steps[steps.length - 1].frame, ticks: 12 }], back, [pause])
  }

  // ---- notes ----

  function save() {
    localStorage.setItem(STORE, JSON.stringify(notes))
    var count = Object.keys(notes).filter(function (k) { return notes[k].redo }).length
    document.getElementById('count').textContent = count + ' to redo'
  }

  function notesFor(name, card) {
    var entry = notes[name] || { redo: false, note: '' }
    var box = document.createElement('div')
    box.className = 'notes'
    var label = document.createElement('label')
    var check = document.createElement('input')
    check.type = 'checkbox'
    check.checked = entry.redo
    label.append(check, ' Redo this')
    var text = document.createElement('textarea')
    text.placeholder = 'What is wrong with it, or what to change'
    text.value = entry.note
    text.setAttribute('aria-label', 'Note for ' + name)
    function update() {
      notes[name] = { redo: check.checked, note: text.value }
      card.dataset.redo = String(check.checked)
      save()
    }
    check.addEventListener('change', update)
    text.addEventListener('input', update)
    card.dataset.redo = String(entry.redo)
    box.append(label, text)
    return box
  }

  // ---- cards ----

  var players = []
  var cards = document.getElementById('cards')

  function card(title, meta) {
    var el = document.createElement('section')
    el.className = 'card'
    var h = document.createElement('h2')
    h.textContent = title
    var m = document.createElement('p')
    m.className = 'meta'
    m.textContent = meta
    el.append(h, m)
    cards.append(el)
    return el
  }

  // Expressions: still, one row per tone.
  var faces = data.expressions.map(function (e) { var f = decode(e); f.name = e.name; return f })
  var faceCrop = cropOf(faces)
  var faceCard = card('expressions', 'the eight still faces, in mint, peach and lilac')
  faceCard.classList.add('wide')
  var grid = document.createElement('div')
  grid.className = 'faces'
  grid.style.gridTemplateColumns = 'repeat(' + faces.length + ', auto)'
  TONES.forEach(function (tone) {
    faces.forEach(function (f) {
      var fig = document.createElement('figure')
      var c = document.createElement('canvas')
      var cap = document.createElement('figcaption')
      cap.textContent = tone === 'mint' ? f.name : ''
      fig.append(c, cap)
      grid.append(fig)
      players.push({ canvas: c, tone: tone, crop: faceCrop, still: f, steps: [{ frame: f, ticks: 1 }], total: 1, last: '' })
    })
  })
  faceCard.append(grid, notesFor('expressions', faceCard))

  Object.keys(data.animations).forEach(function (name) {
    var anim = data.animations[name]
    var frames = anim.frames.map(decode)
    var still = decode(anim.still)
    var steps = timeline(name, anim, frames)
    var total = steps.reduce(function (sum, s) { return sum + s.ticks }, 0)
    var length = anim.frames.reduce(function (sum, f) { return sum + f.hold }, 0)
    var crop = cropOf(frames.concat([still, rest]))
    var meta = anim.play + (anim.overlay ? ' overlay' : '') + ' · ' + frames.length + ' frames · ' +
      (anim.play === 'select' ? 'picked by voice level' : (length * settings.tickMs / 1000).toFixed(2) + ' s')
    var el = card(name, meta)
    var stage = document.createElement('div')
    stage.className = 'stage'
    TONES.forEach(function (tone) {
      var c = document.createElement('canvas')
      c.title = tone
      stage.append(c)
      players.push({ canvas: c, tone: tone, crop: crop, still: still, steps: steps, total: total, last: '' })
    })
    el.append(stage, notesFor(name, el))
  })

  // ---- playing ----

  var clock = 0
  var before = performance.now()
  function tick(now) {
    clock += (now - before) * state.speed
    before = now
    var ticks = clock / settings.tickMs
    players.forEach(function (p) {
      var frame = p.still
      if (!state.calm) {
        var t = ticks % p.total
        for (var i = 0; i < p.steps.length; i++) {
          if (t < p.steps[i].ticks) { frame = p.steps[i].frame; break }
          t -= p.steps[i].ticks
        }
      }
      var key = p.steps.indexOf(frame) + ':' + (frame === p.still) + ':' + state.fill + ':' + state.size + ':' + state.calm + ':' + frame.cells.length
      if (key === p.last && p.lastFrame === frame) return
      p.last = key
      p.lastFrame = frame
      draw(p.canvas, frame, p.tone, p.crop)
    })
    requestAnimationFrame(tick)
  }

  // ---- controls ----

  function picker(id, name, values, current, onPick) {
    var group = document.getElementById(id)
    values.forEach(function (v) {
      var input = document.createElement('input')
      input.type = 'radio'
      input.name = name
      input.id = name + '-' + v.value
      input.checked = v.value === current
      var label = document.createElement('label')
      label.htmlFor = input.id
      label.textContent = v.label
      input.addEventListener('change', function () { onPick(v.value) })
      group.append(input, label)
    })
  }
  picker('speed', 'speed', [{ value: 0.25, label: '¼×' }, { value: 0.5, label: '½×' }, { value: 1, label: '1×' }, { value: 2, label: '2×' }], 1, function (v) { state.speed = v })
  picker('size', 'size', [{ value: 3, label: '3×' }, { value: 4, label: '4×' }, { value: 6, label: '6×' }, { value: 8, label: '8×' }], 4, function (v) { state.size = v })

  var fill = document.getElementById('fill')
  fill.addEventListener('input', function () {
    state.fill = parseFloat(fill.value)
    document.getElementById('fill-value').textContent = state.fill.toFixed(2)
  })
  document.getElementById('calm').addEventListener('change', function (e) { state.calm = e.target.checked })

  document.getElementById('export').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify({ exported: new Date().toISOString(), notes: notes }, null, 2)], { type: 'application/json' })
    var a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'ghost-review-notes.json'
    a.click()
    setTimeout(function () { URL.revokeObjectURL(a.href) }, 1000)
  })
  document.getElementById('clear').addEventListener('click', function () {
    if (!confirm('Clear every redo box and note?')) return
    notes = {}
    save()
    location.reload()
  })

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    state.calm = true
    document.getElementById('calm').checked = true
  }
  save()
  requestAnimationFrame(tick)
})()
</script>
</body>
</html>
`
}
