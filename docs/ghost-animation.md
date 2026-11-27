# The ghost's animation: notes and review log

How Akyu's 32 x 32 ghost is built, and what each review pass found and changed.
Renders are in `docs/ghost/renders/` and are rebuilt with `node scripts/render_ghost.mjs`.

## How it is built

- `src/ghost/art.ts`: every pixel, as text grids. The body (with hand-placed shading
  zones), three tail lobe shapes, eyes, mouths and blush. No colours in it.
- `src/ghost/compose.ts`: puts a pose together from the grids (layers: outline, body,
  face, effects), then colours it for a tone and a fill level.
- `src/ghost/anims.ts`: the animations as poses with hold times, in ticks of 1/12 s.
- `scripts/render_ghost.mjs`: contact sheets, onion skins and 8x GIFs. No packages.

## Choices (one or two lines each)

- Colours: ink, the tone's base / shade / light, empty, empty-shade, blush and a white
  glint. All from the site's existing palette: no new colours.
- The fill cut is measured on each frame's own body, so a stretched or hopping ghost
  shows the same time left. The row on the cut is the tone's light (a water line).
- Squash and stretch repeat or drop one of the identical wall rows (16-23) above
  `LIFT_ROW` (21), so the outline never breaks and the feet stay on their line.
- Lean shifts the rows above `LEAN_ROW` (21) by one pixel. The face rides with the
  head and the tail stays, so the tail follows a beat later.
- Eyes are 2 x 4, one row taller than the brief's 2 x 3. The owner asked for a bigger
  face (see "Rework: a bigger face" at the end).
- Tail lobes share their edge column, which makes the one-pixel V between them. Tail
  poses change only the lobes' bottom row, so the V never doubles.
- Blink, glance and tail flick are overlays: they change only the eyes or the tail and
  play on top of idle. Eyes, body and tail can never move in lockstep.
- Expressions: the eight from the reference sheet. "Angry" is drawn as mildly annoyed,
  and no animation in the brief uses it.
- `tsconfig.json` gained `allowImportingTsExtensions` so Node can import the same `.ts`
  files the site uses (`noEmit` was already on).

## Step A: base sprite, expressions, idle, blink, look

### Base sprite and expressions

- Pass 1: the first silhouette (flat 10-pixel top, straight sides) read as a tombstone,
  and the face sat small and high. Drew four candidate silhouettes side by side and
  picked the egg-shaped dome (8-pixel top, head curve in runs 3-2-1-(2)-1-(2)-1-(3)),
  sides one pixel wider for the last four rows above the tail. Moved the eyes 2 px
  closer (8 apart) and 1 px lower, put the blush level with the mouth, and redrew the
  tail as three rounded 3-row scallops.
- Pass 2: checked at real size (`expressions_actual.png`). At 1x, sad and angry looked
  neutral, so they got two-pixel slanted brows. Happy, focused, sleepy, surprised and
  sad now read at 1x; all eight read at 2x and up.
- Checked in all three tones and at fill 0, 0.5 and 1: fine. When empty, the eye glint
  merges into the white body, which leaves the eye with a notched corner. It still reads
  as an eye, so it stays.
- Weak spot: **curious** is only an asymmetric eye and a one-pixel mouth. It reads at
  4x, but at 1x it looks like neutral.

### idle (8 frames, loop, 27 ticks = 2.25 s)

| # | pose | hold |
|---|------|------|
| 1 | rest | 5 |
| 2 | head stretches up 1 | 2 |
| 3 | body up 1, tail swings left | 3 |
| 4 | up 2, tail left | 5 |
| 5 | up 2, tail straight | 3 |
| 6 | up 2, head squashes down 1 | 2 |
| 7 | up 1, tail swings right | 3 |
| 8 | rest height, tail right | 4 |

- Pass 1: the whole sprite moved as one block, which felt stiff. Added a one-pixel
  stretch going up and a squash coming down, so the head leads, the body follows and
  the tail swings a frame after that.
- Pass 2: the tail sway doubled the outline in the V between lobes (`##` on row 29).
  Redrew the lobes so only the bottom row moves. Checked every tail pose as text: no
  doubled pixels and no breaks.
- Weak spot: during the stretch and squash frames, the fill line moves one row relative
  to the face, because the cut is rounded on a body one row taller or shorter. It reads
  like the liquid sloshing, but if you want it dead still, the cut can be pinned to the
  rest pose.
- Variants (blink, glance, tail flick, look at cursor) are separate short animations
  that the site picks every 4-10 s, so the 2.25 s loop never plays long on its own.

### blink (overlay, 3 frames, once)

half 1, shut 2, half 1 (333 ms). Open is whatever idle is showing.

- Pass 1: the half frame uses an eyelid in the body's shade colour, which reads as
  heavy lids on every tone. On an empty body the lid is the pale shade grey, still visible.
- Pass 2: rechecked after the face moved: fine in all tones and fill levels.

### glance left / right (overlay, 1 frame, once)

Eyes 1 px to the side for 14 ticks (1.17 s), then back.

- Pass 1: reads. Pass 2: rechecked at real size: the 1-pixel shift shows at 1x.

### tail flick (overlay, 3 frames, once)

ripple A 2, ripple B 2, sway left 2, then back to idle's tail.

- Pass 1: subtle, as the brief asks for a tiny flick. Pass 2: rechecked after the lobe
  redraw: no doubled pixels.

### look left / right / up (3 frames, hold; played backwards to return)

| # | left | hold |
|---|------|------|
| 1 | eyes 1 px left | 2 |
| 2 | head leans 1 px left | 2 |
| 3 | tail swings right (follow-through) | 8, then holds |

Right is the mirror. Up: eyes 1 px up, then the head stretches 1 px up, then the tail
ripples.

- Pass 1 (left/right): the lean leaves a one-pixel step in each side at row 20. That is
  what a one-pixel lean looks like at this size, and it reads as a lean in the onion
  skin. Pass 2: confirmed the tail swings the opposite way on the last frame.
- Pass 1 (up): moving the whole body up 1 px looked like a hop. Pass 2: changed it to a
  stretch (the head rises, the tail stays), which reads as "looking up".
- Weak spot: the step in the side shows at 6x and above. If you don't like it, the lean
  could become a two-row shear, at the cost of a second step.

## Step B: the rest of the animations

### New parts (in `art.ts`)

- **Arms**: small stubs that grow out of the sides (`out`, `up`, `point`), used only by
  the nudges. The left arm is the right one mirrored. It has no shade, because light
  from the top left falls on it.
- **Wide** (`width: 1`): each half moves out a pixel and the middle two columns repeat,
  so a squash also gets wider (volume kept) and the face widens with it.
- **Side view** (`width: -1`): leaves out columns 12-20. That keeps one V between two
  lobes and an unbroken outline. With a blank face it is the turn in the spin.
- **Tilt**: rows 0-9 move a pixel sideways (rows 9 and 10 are the same width, so the
  outline holds). It's the "ear-like" perk.
- **Effects**: thinking dots, z's, sparkles and confetti, all in site colours
  (ink-soft, peach, lilac, mint, blush). They stay where they are placed while the ghost
  moves. Sparkles are deep peach and the z's are ink-soft, so both show on a white page.
- **Mouths** for talk: closed (the smile), small, open, wide.
- **Eyes**: `sadSoft` (sad lids without brows, for aww) and `none` (for the back view).
- The fill cut is now measured on the whole body, including any part outside the frame,
  so a ghost that is half out of sight while peeking still shows the right time left.

New overview sheets: `overview.png` (every animation as a row of frames) and
`stills.png` (every reduced-motion frame).

### Pass 1 (all of step B), what was wrong and what changed

- Checked every new shape as text: the wide squash, the side view, all three arms, the
  tilt with and without a lean, and the peek clip. The outlines were whole with no
  doubled pixels, except where an arm meets the head (a one-pixel crease, as at any
  armpit).
- **Nudge waves**: the raised arm hugged the body and read as a bump, not a hand.
  Redrew `up` as a diagonal stub pointing up and out, so `up`/`out` reads as a wave.
- **Left arm**: mirroring put its shade on the lit top-left side. It is drawn unshaded now.
- **Peeking preview**: the GIF began with the ghost at rest in full view. Peeking now
  previews from out of sight (a fix to the preview only).

### Pass 2: rechecked after the fixes

Rechecked every animation in `overview.png`, the contact sheets (three tones, fill 0 /
0.5 / 1) and the GIFs after the arm and shading changes. Notes on each:

| animation | frames · ticks | play | pass 2 |
|---|---|---|---|
| talk | 4 mouths | picked by voice level (0, 0.15, 0.4, 0.7) | reads; plays over idle |
| listening | 6 · 40 | loop | leans in, wide eyes, head-top perk, slow nod. Fine |
| thinking | 6 · 36 | loop | eyes up-right, dots appear one by one, head sways by tilt. Fine |
| focused | 4 · 26 | loop | one pixel of float, slower than idle, brows. Fine |
| peeking | 12 · 47 | once | rises from the bottom edge, looks left and right, happy squint, ducks (stretched smear). Fine |
| sleeping | 5 · 42 | loop | U-shaped closed eyes, one-pixel breath, z grows as it rises. Fine |
| celebrateSmall | 7 · 15 | once | crouch, hop 5 px, hang, stretched fall, wide landing. Fine |
| celebrateMedium | 9 · 18 | once | crouch, hop, side / back / side spin at the top, sparkles, landing. Fine |
| celebrateBig | 12 · 26 | once | 7-tick crouch, stretched jump to 9 px, hang, stretched fall, wide squash, confetti. Fine |
| nudge1 | 6 · 20 | once | glance at the task, two small waves. Fixed in pass 1 (arm) |
| nudge2 | 10 · 29 | once | drifts 3 px closer, waves with the near arm, drifts back. Fixed in pass 1 (arm) |
| nudge3 | 8 · 23 | once | one bounce (crouch and landing), then points at the task. Fine |
| aww | 7 · 34 | once | soft sad eyes and a droop, a slow blink, perks up to a small smile. Fine |

Every hop and jump has a crouch before it and a squash after it. Nothing loops faster
than idle, and the big moves are only in the celebrations.

### Weak spots in step B

- **The spin is three frames** (side, back, side) at 12 fps. It reads as a turn, but at
  4x the blank back can look like the face blinked off. Two more side frames would
  smooth it, at the cost of a longer celebration.
- **Listening's head tilt** leaves a one-pixel dent in the right side under the dome. At
  4x it reads as a cocked head; at 1x it is barely visible.
- **Talk** jumps between mouths with nothing in between. That's normal for lip-sync
  driven by voice level, but the small and open mouths look alike at 1x.
- **Nudge 2's "float closer"** is only 3 px of drift inside the frame. On the site and in
  the app, the code should move the ghost itself, with this animation playing on top.
- **The arms** are new (they aren't in the reference) and appear only in the nudges.
  They're the part I'm least sure of, so look at `nudge1` and `nudge3` closely.
- **Effects and confetti** are only drawn in site colours. There is no yellow, as agreed.

## Not yet done (step C)

`ghost.json` and the sprite sheets, the site changes (sprite, hero ghost, corner ghost,
3D ghost, favicon and link image, reduced motion), `tools/ghost_review.html`, and the
site build, which was failing in Vite before any of this work.

## Rework: a bigger face (asked for by the owner after step B)

The owner's note: "there is a lot of space, like face is small and body is quite big".
The steps above describe the ghost before this change; their row numbers are the old ones.

- Mocked up five versions side by side: two squat bodies (26-28 wide, 21-23 tall), the
  same width 4 rows shorter, and 2 x 3, 2 x 4 and 3 x 4 eyes. The squat bodies read as a
  blob, and the tail started to look like teeth. The 3 x 4 eyes were bold but changed
  the character. Picked the same dome and width, **4 rows shorter (28 x 25)**, with
  **2 x 4 eyes**, the face one row higher, and **3-pixel blush**.
- The ghost now stands on the bottom of the box (top of the head on row 6), so hops and
  stretches have more room. The empty body under the mouth went from 9 rows to 7, and
  the face spans the middle of the head instead of floating above a tall block.
- Moved to fit: the lean line (21), the tilt line (14, so the eyes never split), the
  face (eyes on rows 14-17, mouth and blush on row 18). The thinking dots, z's and
  sparkles moved down 4 rows with the head. The peek heights changed so the same part
  of the face shows. Confetti over the head now stops higher.
- Every eye shape was redrawn for the taller eye: the blink is now half (two lid rows),
  then shut, then half. Curious became a squint on one side and a tall eye on the other.
- Pass 1: checked the expressions in all tones and fill levels, and at real size. All
  eight now read at 2x, and at 1x everything but angry versus focused is clear (both
  have brows). This fixes the old weak spots for curious and sad.
- Pass 2: rechecked every animation in `overview.png`, and as text the riskiest poses:
  a two-row squash with an open mouth, a lean with a tilt, the point arm with a lean,
  the raised arm, the side view, and a two-row stretch with the wide mouth. The outlines
  are whole, the face stays together, and all 63 GIFs decode.
- Trade-off: the ghost is smaller inside its 32 x 32 box (28 x 25 instead of 28 x 29),
  so at the same scale it covers a little less of the screen. Step C sizes the site and
  the icons with this in mind.

## Rebuild after the reference sheet (asked for by the owner)

The owner's note, with the reference sheet attached again: "try to follow how it's built
in the reference, right now this doesn't look good". The rework above made the face
bigger but kept a symmetric tombstone shape, which is not how the reference is built.
Everything above this section describes the older shapes.

**How the reference is built** (I followed this, without copying its pixels):
- a round, bulging head that is most of the ghost;
- a short body that tucks in under the head on one side;
- a tail of rounded wisps that sweeps down and to one side, so the ghost seems to drift;
- a broad highlight hugging the top-left of the head, shade down the right side and
  under the wisps;
- close-set tall eyes with a glint, blush just under and outside them, and a tiny mouth
  between them.

**What changed**
- Body: hand-drawn edges, row by row. The head bulges a pixel past the body on both
  sides (rows 13-18). The waist tucks in on the right (rows 20-22), and the left side
  runs straight down into the tail. The ghost is 29 x 25 (wider than tall, like the
  reference) and stands on the bottom of the box.
- Tail: three rounded wisps (big, middle, small) with tips that sweep down and to the
  left, and shallow creases between them. Each tip can swing a pixel left or right
  (`WISPS`). The old lobes are gone.
- Highlight: a 2-3 pixel band along the top-left curve of the head. Shade: a band
  inside the right edge, the right side of each wisp and the wisps' undersides.
- Face: eyes at columns 12-13 and 20-21 (centred a touch right, because the ghost
  drifts right), rows 14-17. Mouth just under them, blush beside the mouth.
- Squash, lean and tilt lines moved to rows where both sides are straight (lift and lean
  at 22, tilt at 12). The arms grow from the waist and mirror about its middle
  (column 15), because the body is no longer symmetric about the box. Widening splits
  the head through the middle of the face, and the tail inside the middle wisp, so no
  outline doubles. Effects and peek heights moved with the head.

**Pass 1**: checked every row's length and every join between tail rows by hand, then as
text: the base, each tail swing, a two-row wide squash with an open mouth, a lean with a
tilt, each arm, the point with a lean, the side view and a two-row stretch.
Found: the wide squash doubled the middle wisp's edge (`##`). Fixed with a separate split
column for the tail.

**Pass 2**: rechecked the expressions (three tones; fill 0, 0.5 and 1; real size), every
animation in `overview.png`, and nudge 1 up close. All 63 GIFs decode. The side view in
the spin now shows two wisps, which reads well as a turn.

**Weak spots now**
- The wisps' tips are one or two pixels wide, so at 1x the tail reads as a wavy hem
  more than as three wisps. At 2x and up it reads as in the reference.
- The reference uses yellow for sparkles and motion marks. These stay in deep peach,
  because the site has no yellow.
- The reference's extras (headphones, laptop, light bulb, "?", "!!", anger mark, robot
  variant) are not drawn. They aren't in the brief; I can add any of them as effects if
  you want them.

## Step C: exports, the site, and the review page

### Commands

```powershell
node scripts/render_ghost.mjs    # contact sheets, onion skins and GIFs in docs/ghost/renders
node scripts/export_ghost.mjs    # assets/ghost (sheets + ghost.json) and tools/ghost_review.html
npm run icons                    # favicon, touch icon and link image in public/
```

### For the Windows app: `assets/ghost/`

- `sheets/<anim>_<layer>.png` for each of the 21 animations plus `expressions`, with
  layers `body`, `outline`, `face` and `fx` (draw them in that order). Frames are
  48 x 48, side by side on transparent RGBA. The last frame of each sheet is the
  reduced-motion still.
- The body and the eyelids are in key greys (base #808080, shade #404040, light #c0c0c0).
  The app colours them for the tone and the fill level, using the rule in
  `ghost.json` ("fill"), with each frame's body span listed. This is the same rule as
  `paint()` on the site, so the timer works on every frame.
- `ghost.json` has: frame size, box and rest box, layer order, colour keys, the palette
  for each tone and the effect colours, every animation's frames (hold in ticks and
  ms, span, and the full pose), play mode (loop / once / hold / select), overlay
  flags and what each overlay changes, the still frame, talk's voice levels and mouth
  names, and the idle variants with their weights and interval. Only PNG and JSON, so
  PySide can read it all with QImage and the json module.

### The site

- `palette.ts` holds the colours. `sprite.ts` is the site's small API: moods, the rest
  box (the SVG's viewBox, 29 x 25), and a pose's pixels. Hops and effects draw outside
  the viewBox, so a ghost takes the same space in the layout whatever it does.
- `GhostSprite` draws a pose. `useGhostPose` plays an animation frame by frame, with its
  hold times. On idle, focused and listening it adds the weighted variants every 4-10 s.
  With `prefers-reduced-motion` it shows the animation's still and starts no timers.
  The old CSS bob is gone.
- Hero: idles (sleeps on a break). A click plays the small celebration while the 3D
  ghost spins. The 3D ghost builds its blocks from the current frame, keeps its own
  smooth float in place of the loops' one-pixel float, and no longer hops by itself.
- Corner ghost: focused → `focused`, peeking → `lookL`, asleep → `sleeping` (its CSS
  "z" is gone, because the sprite draws its own), celebrating → `celebrateMedium`, then
  idling with a smile. Its CSS hop is gone.
- Every other ghost on the site uses about half its old unit (the sprite is 29 x 25
  instead of 17 x 15), so each one stays about the same size. The demo ghosts blink
  and glance by themselves now.
- Favicon: a hand-drawn 16 x 16 ghost (`ICON_16`), because the full sprite would turn to
  mush in a tab. The touch icon uses the full sprite at 5 px per pixel, the link image
  at 14.

### The review page: `tools/ghost_review.html`

Open it from disk. The frames are inside it; it needs no server. It shows every
animation in mint, peach and lilac, the expressions, and a fill slider, speed (¼× to 2×),
size (3× to 8×) and a reduced-motion switch. Each card has a "Redo this" box and a note.
They are saved in the browser, and "Export notes (JSON)" downloads them as
`ghost-review-notes.json`.

### Checks

- `tsc --noEmit` passes. The Vite build passes when `VITE_SITE_URL` is set, as the GitHub
  Pages workflow sets it. With the blank value in the local `.env`, Vite fails on the
  `og:image` and `canonical` tags. That was already the case before this work; filling in
  `.env` fixes it.
- In the browser (dev server): the site has no console errors, and all 18 ghosts on the
  home page render at their new sizes. The hero shows the 3D ghost, and a click makes it
  spin and hop. The corner ghost switches between focused and sleeping as you scroll; I
  sampled its drawing and the z appears.
- Found and fixed in the browser: a late frame timer from an interrupted "once"
  animation could overwrite the next animation. The corner ghost stayed on idle after
  scrolling from the celebration section into the FAQ. Timers now only advance the frame
  they were set for.
- Review page: all 22 cards and 87 canvases draw. The fill slider, the redo box and
  counter, the notes, saving in the browser and the export were all checked (the export
  was caught in memory, not downloaded).
- Not checked in a browser: reduced motion as an OS setting, because the browser pane
  can't emulate it. The code path is simple (still frame, no timers), and the review
  page's switch shows the same stills.

## Redesign: a small torn-cloth ghost (asked for by the owner)

The owner reviewed four prototypes before this was applied (only the last is kept, as
`docs/ghost/tiny-variation.png`):

1. Symmetric everything → "I want the bottom symmetric, it looks like it's leaning".
2. A flared skirt with a scalloped hem → "not an octopus… like a skirt" / then
   "the bloated head and skirt look bad". He shared the classic arcade ghost as
   inspiration *for the structure only*: a dome straight into the sides and a jagged hem.
   The face, colours, shading and timer fill stay Akyu's own, so it doesn't copy any
   existing character.
3. A torn hem → "the bottom edges are too harsh". The tears became shallower (3 px at
   most) with flat 2-pixel tips, and the torn edge is drawn in ink-soft (selective
   outline) so it reads as thin cloth.
4. Bigger eyes, then "it feels fat / large instead of cute" → a smaller body
   (20 x 21, was 26 x 27) with the same big eyes. Then "eyes a tiny bit smaller,
   about 0.89": pixels can't scale by 0.89, so the eyes keep 3 x 5 but lose their
   bottom corners (13 pixels instead of 15, about 0.87), which reads as a softer,
   slightly smaller oval.

**What the art is now** (`src/ghost/art.ts`):
- Body: a dome (top at row 9) straight into the sides at columns 6 and 25; highlight
  inside the top-left curve, a shade band on the right, two fold lines up from the tears.
- Hem: rows 26-29, three points of different lengths with flat tips and a soft ink-soft
  edge ('h'). Five poses (still, swayL, swayR, rippleA, rippleB); the ripples join at the
  notches so no stray one-pixel spike appears.
- Face: 3 x 5 eyes with rounded bottoms and a 2-pixel glint top-left (both eyes),
  generated from the left eye and mirrored so the face is centred. Mouth under the eyes,
  blush beside it. All eight expressions redrawn at this size.
- Lines moved: lift and lean at row 24, tilt at 14, widen splits at 15, side view drops
  columns 14-17, arms grow from the sides (mirror at 31). Effects moved in and down with
  the smaller head; peek heights shifted for the new eye rows.
- The soft edge is a new outline letter 'h' everywhere: compose (paint → ink-soft), the
  outline sheets, the review page, the 3D blocks, the favicon. `palette.ts` gained
  INK_SOFT (the site's --ink-soft).
- Site: the rest box is 20 x 21, so every ghost got one more pixel unit to stay about the
  size it was; the hero stage is 32 units wide (7/8/11/13 px a unit). Favicon redrawn at
  16 x 16 in the new build; touch icon at 7 px a pixel, link image at 18.

**Pass 1**: expressions in all tones and fills, and every animation in `overview.png`.
Found: the blush touched the side outline and looked clipped → moved a pixel in. Earlier,
while generating: the ripples grew a one-pixel spike where swings met → joined at notches;
the right eye sat a column left of centre → eyes now generated by mirroring.
**Pass 2**: the riskiest poses as text (two-row wide squash with an open mouth and a ripple,
the side view, lean + tilt, both arms with a stretch): outlines whole, face together.
63 GIFs decode, `tsc` passes, the Vite build passes (with `VITE_SITE_URL` set), and in the
browser all 18 ghosts render on the new art with the hero in 3D.

**Weak spots**: when the fill line crosses the eyes, the white glint merges into the
empty (white) part of the body, so the eye looks notched (most visible on the link
image at 60%). The side view in the spin is only 4 pixels narrower, so the turn leans on
the blank back frame.

**Follow-up**: the owner found the one-pixel row under each eye (the rounded bottom) looked
like a stray pupil, "creepy". Removed from every expression: the eyes are now a clean
3 x 4 with the 2-pixel glint top left (12 pixels, about 0.8 of the first 3 x 5).

## For the Windows app

Eight animations were added for the desktop ghost (end of `anims.ts`): `idleLong` (9 s of idle
with a blink and a glance baked in, because the app plays fixed sequences), `peekLoop` (the
app's half-hidden peeking state), `held` (dangling while dragged), `land`, `yawn`, `stir`,
`glanceUp` and `talkLoop`. No arms, small moves, same parts as everything else. They are on the
review page with the rest. The app copies `assets/ghost` with its `scripts/sync_ghost_assets.py`.
