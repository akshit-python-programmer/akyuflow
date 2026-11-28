import { useEffect, useState } from 'react'
import type { AnimationName } from '../ghost/anims'
import { GhostSprite, useReducedMotion } from '../ghost/GhostSprite'
import type { Mood, ToneName } from '../ghost/sprite'
import { clock } from '../lib/format'
import { useInView } from '../lib/inview'
import './MeetAkyu.css'

/**
 * "Meet Akyu": the ghost's moods, each one a real thing it does in the app.
 * Every card plays its own animation while it is on screen; a 'once' animation
 * plays again every few seconds, and again on hover or tap. The swatches tint all
 * of them, as "Tint the ghost" does in the app's Appearance settings.
 */

interface Moment {
  title: string
  body: string
  anim: AnimationName
  mood: Mood
  /** For animations that play once: replay them this often while on screen. */
  every?: number
}

const MOMENTS: readonly Moment[] = [
  {
    title: 'It is your timer',
    body: 'Its body empties as your time runs down, so an hour never slips away quietly.',
    anim: 'focused',
    mood: 'idle',
  },
  {
    title: 'It cheers when you finish',
    body: 'Tick off a task and it does a little dance. Only for finishing, never just for showing up.',
    anim: 'celebrateBig',
    mood: 'happy',
    every: 3200,
  },
  {
    title: 'It naps on your breaks',
    body: 'Take five, ten or fifteen minutes. It sleeps, then gently calls you back.',
    anim: 'sleeping',
    mood: 'rest',
  },
  {
    title: 'It listens',
    body: 'Press a shortcut and just talk. It answers out loud, in a warm voice.',
    anim: 'listening',
    mood: 'idle',
  },
  {
    title: 'It thinks it through',
    body: 'It works out a plan, then shows you before anything changes.',
    anim: 'thinking',
    mood: 'idle',
  },
  {
    title: 'It waves when you drift',
    body: 'A small wave, then one kind question. Never a scolding.',
    anim: 'nudge2',
    mood: 'idle',
    every: 3000,
  },
]

const TONES: ReadonlyArray<{ id: ToneName; label: string; swatch: string }> = [
  { id: 'mint', label: 'Mint', swatch: 'var(--mint)' },
  { id: 'peach', label: 'Peach', swatch: 'var(--peach)' },
  { id: 'lilac', label: 'Lilac', swatch: 'var(--lilac)' },
]

/** The timer card's ghost drains over ten seconds, standing in for twenty-five minutes. */
const DRAIN_MS = 10_000
const SESSION_SEC = 25 * 60

function MomentCard({ moment, tone, live }: { moment: Moment; tone: ToneName; live: boolean }) {
  const calm = useReducedMotion()
  const [replays, setReplays] = useState(0)
  const [drained, setDrained] = useState(0.35)
  const isTimer = moment.anim === 'focused'

  // Replay a one-off animation every few seconds while the card is on screen.
  useEffect(() => {
    if (!live || calm || !moment.every) return
    const timer = window.setInterval(() => setReplays((n) => n + 1), moment.every)
    return () => window.clearInterval(timer)
  }, [live, calm, moment.every])

  // The timer drains in steps, then fills again: a session, then the next.
  useEffect(() => {
    if (!isTimer || !live || calm) return
    const started = performance.now()
    const timer = window.setInterval(() => {
      setDrained(((performance.now() - started) % DRAIN_MS) / DRAIN_MS)
    }, 250)
    return () => window.clearInterval(timer)
  }, [isTimer, live, calm])

  const level = isTimer ? 1 - drained : moment.mood === 'rest' ? 0.55 : 1

  return (
    <li className="meet__card card" onPointerEnter={() => setReplays((n) => n + 1)}>
      <div className="meet__stage" aria-hidden="true">
        {isTimer && <span className="meet__clock pixel">{clock(SESSION_SEC * (1 - drained))}</span>}
        <GhostSprite
          className="meet__ghost"
          tone={tone}
          level={level}
          mood={moment.mood}
          anim={live ? moment.anim : undefined}
          then={moment.every ? 'idle' : undefined}
          playKey={replays}
        />
        <span className="meet__shadow notch" />
      </div>
      <h3>{moment.title}</h3>
      <p className="small soft">{moment.body}</p>
    </li>
  )
}

export function MeetAkyu() {
  const [ref, live] = useInView<HTMLDivElement>(0.15)
  const [tone, setTone] = useState<ToneName>('mint')

  return (
    <section className="section meet" id="meet" data-recap="Meet Akyu">
      <div className="wrap">
        <header className="sechead sechead--center" data-reveal>
          <p className="kicker pixel">
            <b>01</b>
            <span>Meet Akyu</span>
          </p>
          <h2>A tiny friend that lives on your screen.</h2>
          <p className="lede">
            Akyu floats above your other windows, small and calm. Drag it anywhere. It snaps to the edges and hides
            itself during full-screen apps and presentations.
          </p>
        </header>

        <div ref={ref}>
          <ul className="meet__grid" data-reveal>
            {MOMENTS.map((moment) => (
              <MomentCard key={moment.title} moment={moment} tone={tone} live={live} />
            ))}
          </ul>
        </div>

        <div className="meet__tones" role="group" aria-label="Tint the ghost" data-reveal>
          <span className="small soft">Tint it to match your theme:</span>
          {TONES.map((t) => (
            <button
              key={t.id}
              type="button"
              className="meet__tone"
              aria-pressed={tone === t.id}
              onClick={() => setTone(t.id)}
            >
              <span className="meet__swatch" style={{ background: t.swatch }} aria-hidden="true" />
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
