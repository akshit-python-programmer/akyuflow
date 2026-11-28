import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import { INK, type Mood } from '../ghost/sprite'
import { clock } from '../lib/format'
import { setOnStage } from '../lib/visit'
import { site } from '../site.config'
import { Glass } from './Glass'
import { NudgePanel } from './NudgePanel'
import { PixelArt } from './PixelArt'
import { PixelBox } from './PixelBox'
import './Demo.css'

/**
 * The hero's demo.
 *
 * With site.demoVideo.src set, this is your real screen recording.
 * Until then it is a drawn, looping scene of what the app does today: select an
 * email, press the shortcut and ask Akyu out loud what to reply; it answers and
 * offers to add the prep to your day, which you Apply. Then a short check-in when
 * you drift. The caption says plainly that it is an illustration.
 */
export function Demo({ part = 'all' }: { part?: 'all' | 'drift' }) {
  // The 'drift' part is the same drawn scene, played from the video's distraction to the check-in.
  return site.demoVideo.src && part === 'all' ? <DemoVideo /> : <DemoScene part={part} />
}

function DemoVideo() {
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  return (
    <figure className="demo">
      <PixelBox shadow className="demo__frame">
        <video
          className="demo__video"
          src={site.demoVideo.src}
          poster={site.demoVideo.poster || undefined}
          controls
          muted
          loop
          playsInline
          autoPlay={!calm}
          preload="metadata"
          aria-label="Demo of Akyu"
        />
      </PixelBox>
      <figcaption className="demo__meta">
        <p className="small soft">A short look at Akyu.</p>
      </figcaption>
    </figure>
  )
}

const LOOP_MS = 20_300
/** The ghost timer in the scene starts here and counts down in real seconds. */
const START_SEC = 24 * 60 + 12

type Phase =
  | 'work'
  | 'mail'
  | 'look'
  | 'keys'
  | 'listen'
  | 'answer'
  | 'applied'
  | 'calm'
  | 'lure'
  | 'drift'
  | 'nudge'
  | 'aim'
  | 'click'
  | 'back'

const CUES: ReadonlyArray<readonly [number, Phase]> = [
  [0, 'work'],
  [900, 'mail'],
  [1_900, 'look'],
  [2_900, 'keys'],
  [3_700, 'listen'],
  [5_800, 'answer'],
  [7_900, 'applied'],
  [9_500, 'calm'],
  [9_900, 'lure'],
  [11_100, 'drift'],
  [13_700, 'nudge'],
  [15_300, 'aim'],
  [16_300, 'click'],
  [16_700, 'back'],
  [18_900, 'calm'],
]

const DRIFT_STARTS = 11_100
const WORK_RESUMES = 16_700

function phaseAt(t: number): Phase {
  let phase: Phase = 'work'
  for (const [at, name] of CUES) if (t >= at) phase = name
  return phase
}

/** How much of the report has been typed, 0 to 1. Typing stops while the scene drifts. */
function typedAt(t: number): number {
  const worked = t < DRIFT_STARTS ? t : t < WORK_RESUMES ? DRIFT_STARTS : DRIFT_STARTS + (t - WORK_RESUMES)
  return worked / (DRIFT_STARTS + LOOP_MS - WORK_RESUMES)
}

const MOOD: Record<Phase, Mood> = {
  work: 'idle',
  mail: 'left',
  look: 'left',
  keys: 'idle',
  listen: 'idle',
  answer: 'happy',
  applied: 'happy',
  calm: 'idle',
  lure: 'right',
  drift: 'left',
  nudge: 'idle',
  aim: 'idle',
  click: 'happy',
  back: 'happy',
}

/** Where the cursor rests, as percentages of the scene, when it is not following something. */
const CURSOR_REST: Partial<Record<Phase, readonly [number, number]>> = {
  work: [38, 60],
  calm: [38, 60],
  keys: [52, 46],
  listen: [52, 46],
  lure: [80, 15],
  drift: [44, 50],
  nudge: [44, 50],
}

const TIMES = ['4:12', '10:03', '0:58', '12:40', '3:21', '8:15']
const LINE_WIDTHS = [92, 97, 64, 95, 88, 99, 71, 93, 58]
const TILE_COLORS = ['#ffb58c', '#b9b0ff', '#ffe08a', '#ff8fa8', '#9fd8ff', '#a9f2dd']

export const CURSOR_ROWS = [
  '#..........',
  '##.........',
  '#o#........',
  '#oo#.......',
  '#ooo#......',
  '#oooo#.....',
  '#ooooo#....',
  '#oooooo#...',
  '#ooooooo#..',
  '#oooooooo#.',
  '#ooooo#####',
  '#oo#oo#....',
  '#o#.#oo#...',
  '##..#oo#...',
  '#....#oo#..',
  '.....###...',
]
export const CURSOR_COLORS = { '#': INK, o: '#ffffff' }

const MIC_ROWS = [
  '...###...',
  '..#####..',
  '..#####..',
  '..#####..',
  '#.#####.#',
  '#.#####.#',
  '##.###.##',
  '.##...##.',
  '..#####..',
  '....#....',
  '....#....',
  '..#####..',
]
const MIC_COLORS = { '#': INK }

const STORY =
  'Animated illustration. Someone is writing a report with the Akyu ghost in the corner of the screen; its body is ' +
  'the timer. An email arrives that says “We have a meeting today at 4.” The person selects the text, presses ' +
  'Ctrl+Shift+F10 and asks out loud what to reply. Akyu suggests a short reply and offers to add “Prep for the ' +
  'meeting” at 3:30 pm; Apply is pressed and it is added. Then a video site takes over the screen and the ghost asks ' +
  '“Still on the report?” with two buttons, Back to task and This is part of the task, and quiet links for a break, ' +
  'Why? and Not now. Back to task is pressed and the report returns.'

/** Where the loop restarts for the 'drift' part: just before the notification arrives. */
const DRIFT_PART_FROM = 9_500

const DRIFT_STORY =
  'Animated illustration. Someone is writing a report with the Akyu ghost in the corner of the screen. A notification ' +
  'about funny cat videos arrives and a video player takes over the screen. After a few minutes the ghost asks “Still ' +
  'on the report?” with two buttons, Back to task and This is part of the task. Back to task is pressed and the report ' +
  'returns.'

/** The phases in which the email is on screen, and in which its text is selected. */
const MAIL_UP: ReadonlySet<Phase> = new Set(['mail', 'look', 'keys', 'listen', 'answer', 'applied'])

function DemoScene({ part }: { part: 'all' | 'drift' }) {
  const from = part === 'drift' ? DRIFT_PART_FROM : 0
  const calm = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const frame = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const time = useRef<HTMLElement>(null)
  const played = useRef<HTMLSpanElement>(null)
  // With reduced motion the scene opens paused on its most telling frame: Akyu's answer (or, for the drift part, the check-in).
  const t = useRef(calm ? (part === 'drift' ? 14_500 : 7_000) : from)
  const phaseNow = useRef<Phase>(phaseAt(t.current))
  const [phase, setPhase] = useState<Phase>(phaseNow.current)
  const [loop, setLoop] = useState(0)
  const [playing, setPlaying] = useState(!calm)
  const [onScreen, setOnScreen] = useState(false)
  const [cursor, setCursor] = useState<readonly [number, number]>(CURSOR_REST.work!)

  const offTask = phase === 'drift' || phase === 'nudge' || phase === 'aim' || phase === 'click'

  const paint = useCallback(() => {
    const now = t.current
    const next = phaseAt(now)
    if (next !== phaseNow.current) {
      phaseNow.current = next
      setPhase(next)
    }
    if (time.current) time.current.textContent = clock(START_SEC - Math.floor(now / 1000))
    scene.current?.style.setProperty('--typed', typedAt(now).toFixed(3))
    played.current?.style.setProperty('--played', String(Math.min(1, (Math.floor(now / 1000) + 1) / (LOOP_MS / 1000))))
  }, [])

  useLayoutEffect(paint, [paint])

  useEffect(() => {
    const el = frame.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setOnScreen(entry.intersectionRatio >= 0.15)
        // The scene has its own ghost, so the corner ghost stays out of the way while it is in view.
        setOnStage('demo', entry.intersectionRatio >= 0.35)
      },
      { threshold: [0, 0.15, 0.35] },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      setOnStage('demo', false)
    }
  }, [])

  useEffect(() => {
    if (!playing || !onScreen) return
    let raf = 0
    let last = performance.now()
    const step = (now: number) => {
      // Real elapsed time, so a slow or throttled display skips ahead instead of running in slow motion.
      // The cap only stops a long-hidden tab from leaping forward on return.
      const dt = Math.min(now - last, 1000)
      last = now
      const before = t.current
      const next = before + dt
      // Past the end, start again at the loop's own beginning (which is later for a part).
      t.current = next < LOOP_MS ? next : from + ((next - LOOP_MS) % (LOOP_MS - from))
      if (t.current < before) setLoop((n) => n + 1)
      paint()
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, onScreen, paint, from])

  // The cursor follows the story: across the email's line to select it, onto Apply, onto "Back to task".
  useLayoutEffect(() => {
    const rest = CURSOR_REST[phase]
    if (rest) {
      setCursor(rest)
      return
    }
    const root = scene.current
    if (!root) return
    const pick: Partial<Record<Phase, readonly [string, number, number]>> = {
      mail: ['.mail__text', 0.04, 0.7],
      look: ['.mail__text', 0.98, 0.7],
      answer: ['[data-apply]', 0.6, 0.55],
      applied: ['[data-apply]', 0.6, 0.55],
      aim: ['[data-choice="back"]', 0.62, 0.5],
      click: ['[data-choice="back"]', 0.62, 0.5],
      back: ['[data-choice="back"]', 0.62, 0.5],
    }
    const aim = pick[phase]
    const target = aim && root.querySelector<HTMLElement>(aim[0])
    if (!aim || !target) return
    const a = root.getBoundingClientRect()
    const b = target.getBoundingClientRect()
    if (a.width === 0 || a.height === 0) return
    setCursor([
      ((b.left + b.width * aim[1] - a.left) / a.width) * 100,
      ((b.top + b.height * aim[2] - a.top) / a.height) * 100,
    ])
  }, [phase])

  return (
    <figure className="demo">
      <div ref={frame} className="demo__stage">
        <PixelBox shadow className="demo__frame">
          <div
            className="scene"
            ref={scene}
            data-phase={phase}
            data-mail={MAIL_UP.has(phase) ? '' : undefined}
            role="img"
            aria-label={part === 'drift' ? DRIFT_STORY : STORY}
          >
            <div className="scene__all" aria-hidden="true">
              <div className="win win--task">
                <div className="win__bar">
                  <span className="win__icon" />
                  Q3 report
                  <span className="win__ctl" />
                </div>
                <div className="win__body doc" key={loop}>
                  <span className="doc__tools">
                    <i />
                    <i />
                    <i />
                    <b />
                    <b />
                  </span>
                  <span className="doc__title" />
                  {LINE_WIDTHS.map((width, i) => (
                    <span key={i} className="doc__line" style={{ '--i': i, '--w': `${width}%` } as CSSProperties} />
                  ))}
                  <span className="doc__chart">
                    {[38, 62, 48, 80, 100].map((h, i) => (
                      <i key={i} style={{ '--h': `${h}%`, '--k': i } as CSSProperties} />
                    ))}
                    <em>Q3</em>
                  </span>
                </div>
              </div>

              <div className="scene__toast">
                <span className="scene__bell" />
                <span>
                  <b className="pixel">New for you</b>
                  <span className="pixel">10 hours of funny cats</span>
                </span>
              </div>

              <div className="win win--drift">
                <div className="win__bar">
                  <span className="win__icon win__icon--peach" />
                  Videos · funny cats
                  <span className="win__ctl" />
                </div>
                <div className="win__body tube">
                  <div className="tube__main">
                    <span className="tube__screen">
                      <span className="tube__cat" />
                      <span className="tube__live pixel">Playing</span>
                    </span>
                    <span className="tube__bar">
                      <i />
                    </span>
                    <span className="tube__title">
                      <b />
                      <b />
                    </span>
                  </div>
                  <div className="tube__side">
                    <span className="pixel tube__next">Up next · autoplay</span>
                    {TILE_COLORS.slice(0, 3).map((color, i) => (
                      <span key={color} className="feed__tile">
                        <span className="feed__thumb" style={{ '--c': color } as CSSProperties}>
                          <small className="pixel">{TIMES[i]}</small>
                        </span>
                        <span className="feed__row">
                          <i />
                          <span>
                            <b />
                            <b />
                          </span>
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="win win--mail">
                <div className="win__bar">
                  <span className="win__icon win__icon--sky" />
                  Inbox
                  <span className="win__ctl" />
                </div>
                <div className="win__body mail">
                  <span className="mail__chips">
                    <em>Inbox</em>
                    <em>Work</em>
                    <em className="mail__new">New</em>
                  </span>
                  <span className="mail__from">
                    <i>S</i>
                    <b>Sam</b>
                    <small>3:12 PM</small>
                  </span>
                  <span className="mail__subject pixel">Today</span>
                  <p className="mail__text pixel">
                    <span className="mail__sel">We have a meeting today at 4.</span>
                  </p>
                  <span className="mail__line" />
                  <span className="mail__line mail__line--short" />
                </div>
              </div>

              <div className="scene__keys">
                <span className="scene__keycaps">
                  <kbd className="pixel">Ctrl</kbd>
                  <kbd className="pixel">Shift</kbd>
                  <kbd className="pixel">F10</kbd>
                </span>
                <span className="scene__keyline pixel">Ask about this</span>
              </div>

              <div className="scene__taskbar">
                <i />
                <i />
                <i />
                <i />
                <span className="scene__wifi" aria-hidden="true" />
                <span className="scene__clock pixel">3:14 PM</span>
              </div>

              <div className="scene__dock">
                <span className="scene__hello pixel">Welcome back.</span>
                <span className="scene__pill pixel" data-off={offTask ? '' : undefined}>
                  <span>{offTask ? 'Off task?' : 'Report'}</span>
                  <b ref={time}>{clock(START_SEC)}</b>
                </span>
                <span className="scene__mic" data-mic data-pressed={phase === 'listen' ? '' : undefined}>
                  <PixelArt rows={MIC_ROWS} colors={MIC_COLORS} />
                </span>
                <GhostSprite className="scene__ghost" level={0.54} mood={MOOD[phase]} bob={!calm} />
              </div>

              <div className="scene__nudge">
                <NudgePanel decorative line="Still on the report?" pressed={phase === 'click' ? 'back' : null} />
              </div>

              <div className="scene__voice pixel">
                <span className="scene__wave">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span className="scene__heard">“What should I reply?”</span>
              </div>

              <div className="scene__answer">
                <Glass className="answer" radius={24}>
                  <div className="nudge__say">
                    <GhostSprite className="nudge__ghost" level={0.55} mood="happy" bob />
                    <p className="nudge__line pixel">Meeting at 4. Try this:</p>
                  </div>
                  <p className="answer__reply pixel">“Got it, see you at 4!”</p>
                  <p className="answer__todo pixel">And for your day:</p>
                  <p className="answer__change pixel">
                    <span>+ Prep for the meeting</span>
                    <b>3:30 pm</b>
                  </p>
                  <div className="answer__actions">
                    <span className="answer__apply" data-apply data-pressed={phase === 'applied' ? '' : undefined}>
                      {phase === 'applied' ? 'Added ✓' : 'Apply'}
                    </span>
                    <span className="answer__cancel">{phase === 'applied' ? 'Undo' : 'Cancel'}</span>
                  </div>
                </Glass>
              </div>

              <span className="scene__cursor" style={{ left: `${cursor[0]}%`, top: `${cursor[1]}%` }}>
                <PixelArt rows={CURSOR_ROWS} colors={CURSOR_COLORS} />
              </span>
            </div>
          </div>
        </PixelBox>
      </div>

      <figcaption className="demo__meta">
        <p className="small soft">
          {part === 'drift'
            ? 'Akyu checking in when you drift. This is a drawn illustration, not a screen recording.'
            : 'Akyu at work: select an email, press the shortcut and ask out loud. Akyu answers, offers a change you can Apply, and checks in when you drift. A drawn illustration of the app, not a screen recording.'}
        </p>
        <div className="demo__ctl">
          <span className="demo__played" ref={played} aria-hidden="true" />
          <button type="button" className="demo__toggle" onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
            <span className="sr-only"> the illustration</span>
          </button>
        </div>
      </figcaption>
    </figure>
  )
}
