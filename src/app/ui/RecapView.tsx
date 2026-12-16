/**
 * Recap: one plain sentence, three tiles, focus by tag, planned next to
 * actual, and the focus log, for today or any day before. No streaks, no
 * scores, no comparing days. Forgot to stop the timer? Fix a session's times,
 * or remove it.
 */

import { useMemo, useState, type CSSProperties } from 'react'
import { summarise } from '../model/brain'
import { addDays, dayKey, dayLabel, durationLabel, fromInputTime, longDay, minutesOf, momentOf, today, toInputTime, timeLabel } from '../model/dates'
import { commit, useAppState } from '../model/store'
import type { Session } from '../model/types'
import { setUi, useUi } from '../model/ui'
import { tagColour } from './parts'

function hm(minutes: number): string {
  const m = Math.round(minutes)
  const h = Math.floor(m / 60)
  return h ? `${h} h ${String(m % 60).padStart(2, '0')}` : `${m} min`
}

function Donut({ parts, total }: { parts: Array<{ tag: string; minutes: number }>; total: number }) {
  const r = 15.915
  let offset = 25
  return (
    <svg className="a-donut" viewBox="0 0 42 42" aria-hidden="true">
      <circle cx="21" cy="21" r={r} fill="none" stroke="var(--line)" strokeWidth="7" />
      {parts.map((p) => {
        const share = (p.minutes / total) * 100
        const el = (
          <circle
            key={p.tag}
            cx="21"
            cy="21"
            r={r}
            fill="none"
            stroke={p.tag === 'untagged' ? 'var(--soft-line)' : tagColour(p.tag)}
            strokeWidth="7"
            strokeDasharray={`${Math.max(0, share - 0.6)} ${100 - Math.max(0, share - 0.6)}`}
            strokeDashoffset={offset}
          />
        )
        offset -= share
        return el
      })}
      <text x="21" y="21" textAnchor="middle" className="a-donut__n">
        {hm(total)}
      </text>
      <text x="21" y="26.5" textAnchor="middle" className="a-donut__l">
        focused
      </text>
    </svg>
  )
}

function SessionRow({ session }: { session: Session }) {
  const [editing, setEditing] = useState(false)
  const day = dayKey(new Date(session.start))
  const [from, setFrom] = useState(toInputTime(minutesOf(session.start)))
  const [to, setTo] = useState(toInputTime(minutesOf(session.end)))
  const minutes = (session.end - session.start) / 60_000
  if (editing) {
    const a = fromInputTime(from)
    const b = fromInputTime(to)
    const valid = a !== undefined && b !== undefined && b > a
    return (
      <li className="a-log__row a-log__row--edit">
        <span>
          <span aria-hidden="true">{session.emoji}</span> {session.title}
        </span>
        <label>
          <span className="sr-only">Started</span>
          <input type="time" className="a-input a-input--time" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <span aria-hidden="true">–</span>
        <label>
          <span className="sr-only">Ended</span>
          <input type="time" className="a-input a-input--time" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <button
          type="button"
          className="a-btn a-btn--small a-btn--primary"
          disabled={!valid}
          onClick={() => {
            commit('Fixed the session’s times', (s) => ({
              ...s,
              sessions: s.sessions.map((x) => (x.id === session.id ? { ...x, start: momentOf(day, a!), end: momentOf(day, b!) } : x)),
            }))
            setEditing(false)
          }}
        >
          Save
        </button>
        <button type="button" className="a-btn a-btn--small" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </li>
    )
  }
  return (
    <li className="a-log__row">
      <span className="pixel">
        {timeLabel(minutesOf(session.start))} – {timeLabel(minutesOf(session.end))}
      </span>
      <span>
        <span aria-hidden="true">{session.emoji}</span> {session.title}
      </span>
      <span className="a-soft">{durationLabel(minutes)}</span>
      <span className="a-log__actions">
        <button type="button" className="a-link" onClick={() => setEditing(true)}>
          Fix times
        </button>
        <button
          type="button"
          className="a-link"
          onClick={() => commit('Removed a focus session', (s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== session.id) }))}
        >
          Remove
        </button>
      </span>
    </li>
  )
}

export function RecapView() {
  const state = useAppState()
  const ui = useUi()
  const day = ui.recapDay ?? today()
  const [summary, setSummary] = useState<{ day: string; text: string } | null>(null)

  const data = useMemo(() => {
    const sessions = state.sessions.filter((s) => dayKey(new Date(s.start)) === day).sort((a, b) => a.start - b.start)
    const focused = sessions.reduce((sum, s) => sum + (s.end - s.start) / 60_000, 0)
    const finished = state.tasks.filter((t) => !t.repeat && t.done && t.doneAt && dayKey(new Date(t.doneAt)) === day && !t.parentId)
    const byTag = new Map<string, number>()
    for (const s of sessions) byTag.set(s.tag ?? 'untagged', (byTag.get(s.tag ?? 'untagged') ?? 0) + (s.end - s.start) / 60_000)
    const tags = [...byTag].map(([tag, minutes]) => ({ tag, minutes })).sort((a, b) => b.minutes - a.minutes)
    const byTask = new Map<string, { title: string; emoji: string; actual: number; planned: number }>()
    for (const s of sessions) {
      if (!s.taskId) continue
      const task = state.tasks.find((t) => t.id === s.taskId)
      const entry = byTask.get(s.taskId) ?? { title: s.title, emoji: s.emoji, actual: 0, planned: task?.minutes ?? 0 }
      entry.actual += (s.end - s.start) / 60_000
      byTask.set(s.taskId, entry)
    }
    const compare = [...byTask.values()].filter((t) => t.planned > 0)
    // On plan: finished within a quarter of the time planned (or quicker).
    const onPlan = compare.filter((t) => t.actual <= t.planned * 1.25).length
    const most = Math.max(1, ...compare.flatMap((t) => [t.planned, t.actual]))
    return { sessions, focused, finished, tags, compare, onPlan, most }
  }, [state.sessions, state.tasks, day])

  const sentence =
    data.finished.length || data.focused >= 1
      ? `You finished ${data.finished.length} ${data.finished.length === 1 ? 'task' : 'tasks'}${data.focused >= 1 ? ` and focused for ${durationLabel(data.focused)}` : ''}.`
      : day === today()
        ? 'Nothing logged yet today. That’s fine: the day isn’t over.'
        : 'A quiet day in Akyu. That’s allowed.'

  return (
    <section className="a-pane a-pane--single a-recap" aria-labelledby="recap-title">
      <header className="a-head">
        <div>
          <p className="a-head__kicker">{longDay(day)}</p>
          <h1 id="recap-title">Recap</h1>
        </div>
        <div className="a-head__side a-seg" role="group" aria-label="Choose a day">
          <button type="button" className="a-btn a-btn--small" aria-label="Day before" onClick={() => setUi({ recapDay: addDays(day, -1) })}>
            ‹
          </button>
          <button type="button" className="a-btn a-btn--small" disabled={day === today()} onClick={() => setUi({ recapDay: today() })}>
            Today
          </button>
          <button
            type="button"
            className="a-btn a-btn--small"
            aria-label="Day after"
            disabled={day >= today()}
            onClick={() => setUi({ recapDay: addDays(day, 1) })}
          >
            ›
          </button>
        </div>
      </header>

      <p className="a-recap__sentence">{sentence}</p>

      <ul className="a-tiles">
        <li>
          <b className="pixel">{data.finished.length}</b>
          <span>finished</span>
        </li>
        <li>
          <b className="pixel">{hm(data.focused)}</b>
          <span>focused</span>
        </li>
        <li>
          <b className="pixel">{data.compare.length ? `${data.onPlan} of ${data.compare.length}` : '–'}</b>
          <span>on plan</span>
        </li>
      </ul>

      <div className="a-recap__charts">
        <div className="a-panelbox">
          <h2 className="a-group__title">Focus by tag</h2>
          {data.tags.length ? (
            <div className="a-donutwrap">
              <Donut parts={data.tags} total={data.focused} />
              <ul className="a-legend">
                {data.tags.map((t) => (
                  <li key={t.tag}>
                    <i style={{ background: t.tag === 'untagged' ? 'var(--soft-line)' : tagColour(t.tag) }} />
                    {t.tag === 'untagged' ? 'No tag' : `#${t.tag}`}
                    <span className="a-soft">{hm(t.minutes)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="a-soft">Start a task’s timer and its time shows here.</p>
          )}
        </div>

        <div className="a-panelbox">
          <h2 className="a-group__title">Planned and actual</h2>
          {data.compare.length ? (
            <>
              <ul className="a-bars">
                {data.compare.map((t) => (
                  <li key={t.title}>
                    <span className="a-bars__task">
                      <span aria-hidden="true">{t.emoji}</span> {t.title}
                    </span>
                    <span className="a-bars__bar a-bars__bar--plan" style={{ '--w': t.planned / data.most } as CSSProperties} title={`Planned ${durationLabel(t.planned)}`} />
                    <span className="a-bars__bar a-bars__bar--real" style={{ '--w': t.actual / data.most } as CSSProperties} title={`Actual ${durationLabel(t.actual)}`} />
                  </li>
                ))}
              </ul>
              <p className="a-key">
                <i className="a-key__plan" /> planned <i className="a-key__real" /> actual
              </p>
            </>
          ) : (
            <p className="a-soft">Your guesses about time get kinder, and closer, when you can see them next to what happened.</p>
          )}
        </div>
      </div>

      <div className="a-panelbox">
        <h2 className="a-group__title">Focus log</h2>
        {data.sessions.length ? (
          <ul className="a-log">
            {data.sessions.map((s) => (
              <SessionRow key={s.id} session={s} />
            ))}
          </ul>
        ) : (
          <p className="a-soft">No focus sessions on {dayLabel(day).toLowerCase()}.</p>
        )}
      </div>

      <div className="a-recap__summary">
        <button type="button" className="a-btn" onClick={() => setSummary({ day, text: summarise(state, day) })}>
          <span aria-hidden="true">✦</span> Summarise my day
        </button>
        {summary?.day === day && <p className="a-recap__said">{summary.text}</p>}
      </div>
    </section>
  )
}
