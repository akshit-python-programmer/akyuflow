import { useEffect, useState } from 'react'
import type { AnimationName } from '../ghost/anims'
import { GhostSprite, useReducedMotion } from '../ghost/GhostSprite'
import { clock } from '../lib/format'
import { useInView, useStory } from '../lib/inview'
import wallpaper from '../assets/wallpaper.png'
import './TimeSection.css'

/**
 * "Keeps time visible": the ghost as the timer on a little desktop. Its body
 * drains as a session runs (sped up), time's up asks Done / 10 more minutes /
 * Move on, Done gets a celebration, and then a calendar reminder arrives with
 * Start / Snooze 5 min / Skip. All of these are the app's own words.
 */

/** Beats in ms: the session draining, time's up, the press, the cheer, the reminder. */
const BEATS = [5200, 1900, 450, 1700, 2600] as const
const RUN = 0
const UP = 1
const PRESS = 2
const CHEER = 3
const REMIND = 4

const SESSION_SEC = 25 * 60

function useDrain(running: boolean, round: number): number {
  const calm = useReducedMotion()
  const [left, setLeft] = useState(1)
  useEffect(() => {
    if (calm) return
    if (!running) {
      setLeft((now) => (now > 0.5 ? 1 : 0))
      return
    }
    setLeft(1)
    const started = performance.now()
    const timer = window.setInterval(() => {
      setLeft(Math.max(0, 1 - (performance.now() - started) / (BEATS[RUN] - 300)))
    }, 200)
    return () => window.clearInterval(timer)
  }, [running, round, calm])
  return calm ? 0.42 : left
}

function ghostAnim(beat: number): AnimationName {
  if (beat === CHEER) return 'celebrateMedium'
  if (beat === UP || beat === PRESS) return 'nudge1'
  if (beat === REMIND) return 'lookUp'
  return 'focused'
}

export function TimeSection() {
  const [frame, live] = useInView<HTMLDivElement>(0.3)
  const { beat, round } = useStory(BEATS, live, RUN)
  const left = useDrain(beat === RUN && live, round)
  const calm = useReducedMotion()
  const level = beat === RUN ? left : beat === REMIND ? 1 : 0.02

  return (
    <section className="section time" id="time" data-recap="Keeps time visible">
      <div className="wrap split split--flip">
        <div className="split__copy" data-reveal>
          <p className="kicker pixel">
            <b>04</b>
            <span>Keeps time visible</span>
          </p>
          <h2>Time you can see, so it can’t sneak off.</h2>
          <p className="lede">
            Start a task and the ghost becomes its timer. Its body drains as the minutes pass, on top of whatever
            you’re doing, so you feel time without checking a clock.
          </p>
          <ul className="ticks">
            <li>
              <strong>When time’s up, it just asks:</strong> Done, 10 more minutes, or Move on. No alarm bells.
            </li>
            <li>
              <strong>Five minutes before anything on your calendar,</strong> it tells you what’s next, with Start,
              Snooze and Skip.
            </li>
            <li>
              <strong>Breaks are one click:</strong> 5, 10 or 15 minutes. It naps, then brings you back to the minutes
              you had left.
            </li>
            <li>
              <strong>Quiet when it should be:</strong> quiet hours, snooze, hide for an hour, and silence during
              full-screen apps.
            </li>
          </ul>
        </div>

        <div ref={frame} data-reveal>
          <figure
            className="time__desk card card--peach"
            role="img"
            aria-label="Animated illustration. The Akyu ghost sits on a desktop as a 25-minute timer for “Write report”; its body drains as time passes. At zero it asks “Time’s up. How did it go?” with Done, 10 more minutes and Move on. Done is pressed and the ghost celebrates. Then a reminder says “Lunch with Sam in 5 min” with Start, Snooze 5 min and Skip."
            style={{ backgroundImage: `url(${wallpaper})` }}
          >
            <div className="time__win" aria-hidden="true">
              <div className="time__winbar">
                <span />
                Write report
              </div>
              <div className="time__lines">
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>

            <div className="time__bubbles" aria-hidden="true">
              {(beat === UP || beat === PRESS) && (
                <div className="time__bubble" key={`up-${round}`}>
                  <p className="pixel">Time’s up. How did it go?</p>
                  <div className="time__btns">
                    <span data-pressed={beat === PRESS ? '' : undefined}>Done</span>
                    <span>10 more minutes</span>
                    <span>Move on</span>
                  </div>
                </div>
              )}
              {beat === CHEER && (
                <div className="time__bubble time__bubble--small" key={`cheer-${round}`}>
                  <p className="pixel">Nice. That’s one done.</p>
                </div>
              )}
              {beat === REMIND && (
                <div className="time__bubble" key={`remind-${round}`}>
                  <p className="pixel">Lunch with Sam in 5 min</p>
                  <div className="time__btns">
                    <span>Start</span>
                    <span>Snooze 5 min</span>
                    <span>Skip</span>
                  </div>
                </div>
              )}
            </div>

            <div className="time__ghost" aria-hidden="true">
              <span className="time__read pixel">
                <span>{beat === REMIND ? 'Up next' : 'Write report'}</span>
                <b>{beat === RUN || calm ? clock(SESSION_SEC * left) : beat === REMIND ? '12:30' : '0:00'}</b>
              </span>
              <GhostSprite
                className="time__sprite"
                level={level}
                mood={beat === CHEER ? 'happy' : 'idle'}
                anim={live ? ghostAnim(beat) : undefined}
                then="idle"
                playKey={round * 10 + beat}
              />
            </div>
          </figure>
        </div>
      </div>
    </section>
  )
}
