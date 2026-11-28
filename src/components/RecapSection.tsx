import type { CSSProperties } from 'react'
import { useInView } from '../lib/inview'
import './RecapSection.css'

/**
 * "Recaps your day": a drawn copy of the app's Recap view. One plain sentence,
 * three tiles, focus by tag, planned next to actual, and the focus log. The
 * charts draw themselves when they scroll into view.
 */

const TAGS: ReadonlyArray<{ tag: string; minutes: number; color: string }> = [
  { tag: '#work', minutes: 105, color: 'var(--mint)' },
  { tag: '#study', minutes: 60, color: 'var(--lilac)' },
  { tag: '#home', minutes: 25, color: 'var(--peach)' },
]

const TASKS: ReadonlyArray<{ title: string; emoji: string; planned: number; actual: number }> = [
  { title: 'Report', emoji: '📊', planned: 90, actual: 105 },
  { title: 'Revise ch. 4', emoji: '📚', planned: 60, actual: 60 },
  { title: 'Groceries', emoji: '🛒', planned: 30, actual: 25 },
]

const LOG: ReadonlyArray<readonly [string, string, string]> = [
  ['9:05 – 10:50', 'Report', '1 h 45 min'],
  ['11:30 – 12:30', 'Revise ch. 4', '1 h'],
  ['5:10 – 5:35', 'Groceries', '25 min'],
]

const TOTAL = TAGS.reduce((sum, t) => sum + t.minutes, 0)
const MOST = Math.max(...TASKS.flatMap((t) => [t.planned, t.actual]))

function hm(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`
}

/** A donut drawn as stroked circle segments; each draws itself once on screen. */
function Donut({ drawn }: { drawn: boolean }) {
  const r = 15.915 // circumference of 100, so lengths are percentages
  let offset = 25
  return (
    <svg className="recap2__donut" viewBox="0 0 42 42" aria-hidden="true">
      <circle cx="21" cy="21" r={r} fill="none" stroke="var(--mist)" strokeWidth="7" />
      {TAGS.map((t, i) => {
        const share = (t.minutes / TOTAL) * 100
        const segment = (
          <circle
            key={t.tag}
            cx="21"
            cy="21"
            r={r}
            fill="none"
            stroke={t.color}
            strokeWidth="7"
            strokeDasharray={`${drawn ? share - 0.8 : 0} ${100 - (drawn ? share - 0.8 : 0)}`}
            strokeDashoffset={offset}
            style={{ transitionDelay: `${i * 220}ms` }}
          />
        )
        offset -= share
        return segment
      })}
      <text x="21" y="20.5" textAnchor="middle" className="recap2__donut-n">
        3 h 10
      </text>
      <text x="21" y="26" textAnchor="middle" className="recap2__donut-l">
        focused
      </text>
    </svg>
  )
}

export function RecapSection() {
  const [ref, inView] = useInView<HTMLDivElement>(0.3)

  return (
    <section className="section recap2" id="recap" data-recap="Recaps your day">
      <div className="wrap split split--flip">
        <div className="split__copy" data-reveal>
          <p className="kicker pixel">
            <b>07</b>
            <span>Recaps your day</span>
          </p>
          <h2>See where the day went. Without the report card.</h2>
          <p className="lede">
            One plain sentence, a few calm charts and every focus session, for today or any day before. No streaks, no
            scores, no comparing days.
          </p>
          <ul className="ticks">
            <li>
              <strong>Planned next to actual,</strong> so your guesses about time get kinder, and closer.
            </li>
            <li>
              <strong>Forgot to stop the timer?</strong> Fix any session’s times, or remove it.
            </li>
            <li>
              <strong>Summarise my day:</strong> Akyu writes you a short, friendly summary of what you did.
            </li>
            <li>
              <strong>Where the rest went:</strong> with the activity log on, see which apps took the other hours.
            </li>
          </ul>
        </div>

        <div ref={ref} data-reveal>
          <figure
            className="recap2__panel card card--lilac"
            data-drawn={inView ? '' : undefined}
            aria-label="An example of Akyu's Recap view for one day."
          >
            <p className="recap2__day pixel">Thursday</p>
            <p className="recap2__sentence">You finished 3 tasks and focused for 3 h 10 min.</p>

            <ul className="recap2__tiles">
              <li>
                <b className="pixel">3</b>
                <span>finished</span>
              </li>
              <li>
                <b className="pixel">3 h 10</b>
                <span>focused</span>
              </li>
              <li>
                <b className="pixel">2 of 3</b>
                <span>on plan</span>
              </li>
            </ul>

            <div className="recap2__charts">
              <div className="recap2__chart">
                <p className="recap2__h">Focus by tag</p>
                <div className="recap2__donutwrap">
                  <Donut drawn={inView} />
                  <ul className="recap2__legend">
                    {TAGS.map((t) => (
                      <li key={t.tag}>
                        <i style={{ background: t.color }} />
                        {t.tag}
                        <span className="soft">{hm(t.minutes)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="recap2__chart">
                <p className="recap2__h">Planned and actual</p>
                <ul className="recap2__bars">
                  {TASKS.map((t, i) => (
                    <li key={t.title} style={{ '--i': i } as CSSProperties}>
                      <span className="recap2__task">
                        <span aria-hidden="true">{t.emoji}</span> {t.title}
                      </span>
                      <span
                        className="recap2__bar recap2__bar--plan"
                        style={{ '--w': t.planned / MOST } as CSSProperties}
                        title={`Planned ${hm(t.planned)}`}
                      />
                      <span
                        className="recap2__bar recap2__bar--real"
                        style={{ '--w': t.actual / MOST } as CSSProperties}
                        title={`Actual ${hm(t.actual)}`}
                      />
                    </li>
                  ))}
                </ul>
                <p className="recap2__key small soft">
                  <i className="recap2__swatch recap2__swatch--plan" /> planned
                  <i className="recap2__swatch recap2__swatch--real" /> actual
                </p>
              </div>
            </div>

            <div className="recap2__log">
              <p className="recap2__h">Focus log</p>
              <ul>
                {LOG.map(([when, task, length]) => (
                  <li key={when}>
                    <span className="pixel">{when}</span>
                    <span>{task}</span>
                    <span className="soft">{length}</span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="recap2__summary">
              <span className="recap2__sparkle" aria-hidden="true">
                ✦
              </span>
              Summarise my day
            </p>
          </figure>
        </div>
      </div>
    </section>
  )
}
