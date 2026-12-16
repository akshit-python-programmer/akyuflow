/** Today, Inbox, Week and Tags. */

import { useMemo, useState } from 'react'
import { GhostSprite } from '../../ghost/GhostSprite'
import {
  addDays,
  dayLabel,
  durationLabel,
  durationShort,
  fromKey,
  longDay,
  mondayOf,
  nowMinutes,
  shortDate,
  timeLabel,
  today,
  type DayKey,
} from '../model/dates'
import { fitUnscheduled, replanFrom, unscheduledMinutes, type Move } from '../model/planner'
import { byDayOrder, commit, tasksOn, updateTask, useAppState, visible } from '../model/store'
import type { Task } from '../model/types'
import { openPanel, setUi, useUi } from '../model/ui'
import { DayCalendar } from './DayCalendar'
import { useNow } from './look'
import { addFromText, QuickAdd, Sheet, TagChip, tagColour, TaskList, toggleDone } from './parts'

function MovesSheet({ title, intro, moves, done, onClose }: { title: string; intro: string; moves: Move[]; done: string; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="a-sheet__intro">{intro}</p>
      <ul className="a-change">
        {moves.map((m) => (
          <li key={m.id}>
            <span aria-hidden="true">{m.emoji}</span> {m.title}
            <span className="a-change__arrow">
              {m.from !== undefined ? timeLabel(m.from) : 'no time'} → <b>{m.toDay ? 'Tomorrow' : timeLabel(m.to!)}</b>
            </span>
          </li>
        ))}
      </ul>
      <div className="a-sheet__actions">
        <button
          type="button"
          className="a-btn a-btn--primary"
          autoFocus
          onClick={() => {
            commit(done, (s) => {
              let tasks = s.tasks
              for (const m of moves) tasks = updateTask(tasks, m.id, m.toDay ? { day: m.toDay, start: undefined } : { start: m.to })
              return { ...s, tasks }
            })
            onClose()
          }}
        >
          Apply
        </button>
        <button type="button" className="a-btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Sheet>
  )
}

export function TodayView() {
  const state = useAppState()
  useNow(30_000)
  const day = today()
  const [sheet, setSheet] = useState<'replan' | 'fit' | null>(null)
  const all = tasksOn(state.tasks, day).sort(byDayOrder)
  const open = all.filter((t) => !t.done)
  const done = all.filter((t) => t.done)
  const roots = all.filter((t) => !t.parentId)
  const finished = roots.filter((t) => t.done).length
  const now = nowMinutes()
  const replan = replanFrom({ tasks: state.tasks, day, now, dayEnd: state.settings.dayEnd, runningTaskId: state.focus?.taskId })
  const loose = unscheduledMinutes(state.tasks, day)
  const fit = sheet === 'fit' ? fitUnscheduled({ tasks: state.tasks, day, from: Math.max(now, state.settings.dayStart), dayEnd: state.settings.dayEnd }) : []
  const name = state.settings.name

  return (
    <div className="a-today">
      <section className="a-pane a-pane--list" aria-labelledby="today-title">
        <header className="a-head">
          <div>
            <p className="a-head__kicker">{longDay(day)}</p>
            <h1 id="today-title">{greeting(name)}</h1>
          </div>
          <div className="a-head__side">
            {roots.length > 0 && (
              <p className="a-progress" aria-label={`${finished} of ${roots.length} done`}>
                <span className="pixel">
                  {finished} of {roots.length}
                </span>{' '}
                done
              </p>
            )}
            <button type="button" className="a-btn a-btn--primary" onClick={() => openPanel('plan')}>
              Plan my day
            </button>
          </div>
        </header>

        {replan.length > 0 && (
          <div className="a-banner" role="status">
            <span>
              <b>Running behind?</b> {replan.length === 1 ? 'One thing is' : `${replan.length} things are`} past their time.
            </span>
            <button type="button" className="a-btn a-btn--small" onClick={() => setSheet('replan')}>
              Replan from now
            </button>
          </div>
        )}

        <QuickAdd day={day} />

        <TaskList
          tasks={open}
          empty={
            <div className="a-empty">
              <GhostSprite unit={4} tone={state.settings.tone} anim="idle" mood="happy" />
              <p className="pixel">{done.length ? 'All done for today. Nice.' : 'Nothing on today yet.'}</p>
              <p className="a-empty__sub">
                {done.length
                  ? 'Anything else can wait. Or add one more thing above.'
                  : 'Tell me your day in a sentence and I’ll fit it into time.'}
              </p>
              {!done.length && (
                <button type="button" className="a-btn a-btn--primary" onClick={() => openPanel('plan')}>
                  Plan my day
                </button>
              )}
            </div>
          }
        />

        {loose > 0 && open.length > 0 && (
          <p className="a-hint">
            {durationLabel(loose)} of today’s work has no time yet. Drag it onto the calendar, or{' '}
            <button type="button" className="a-link" onClick={() => setSheet('fit')}>
              fit it into the day
            </button>
            .
          </p>
        )}

        {done.length > 0 && (
          <details className="a-done">
            <summary>
              Done today <span className="pixel">{done.filter((t) => !t.parentId).length}</span>
            </summary>
            <TaskList tasks={done} />
          </details>
        )}
      </section>

      <section className="a-pane a-pane--cal" aria-label="Calendar">
        <DayCalendar day={day} />
      </section>

      {sheet === 'replan' && (
        <MovesSheet
          title="Replan from now"
          intro="Unfinished work moves forward from now, around your fixed events. What won’t fit goes to tomorrow."
          moves={replan}
          done="Replanned the rest of today"
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'fit' && (
        <MovesSheet
          title="Fit it into the day"
          intro={fit.length ? 'Here’s where your unscheduled work fits, from now.' : 'Nothing to fit.'}
          moves={fit}
          done="Gave today’s work a time"
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  )
}

function greeting(name: string): string {
  const h = new Date().getHours()
  const part = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  return name ? `${part}, ${name}` : part
}

export function InboxView() {
  const state = useAppState()
  const inbox = visible(state.tasks)
    .filter((t) => !t.day && !t.done)
    .sort((a, b) => b.order - a.order)
  const later = (task: Task, day: DayKey) =>
    commit(`Moved ${task.title} to ${dayLabel(day).toLowerCase()}`, (s) => ({ ...s, tasks: updateTask(s.tasks, task.id, { day }) }))
  return (
    <section className="a-pane a-pane--single" aria-labelledby="inbox-title">
      <header className="a-head">
        <div>
          <p className="a-head__kicker">Decide later</p>
          <h1 id="inbox-title">Inbox</h1>
        </div>
      </header>
      <p className="a-lede">Anything you don’t want to decide on yet. It waits here, with no date and no pressure.</p>
      <QuickAdd placeholder="Drop a thought here… it gets a day when you’re ready" />
      <TaskList
        tasks={inbox}
        extra={(task) => (
          <>
            <button type="button" className="a-chipbtn" onClick={() => later(task, today())}>
              Today
            </button>
            <button type="button" className="a-chipbtn" onClick={() => later(task, addDays(today(), 1))}>
              Tomorrow
            </button>
          </>
        )}
        empty={
          <div className="a-empty">
            <GhostSprite unit={4} tone={state.settings.tone} anim="sleeping" mood="rest" level={0.55} />
            <p className="pixel">Inbox zero.</p>
            <p className="a-empty__sub">Pages you park from a nudge land here too.</p>
          </div>
        }
      />
    </section>
  )
}

function WeekColumn({ day, tasks, isInbox = false }: { day?: DayKey; tasks: Task[]; isInbox?: boolean }) {
  const [over, setOver] = useState(false)
  const [adding, setAdding] = useState('')
  const isToday = day === today()
  const minutes = tasks.filter((t) => !t.done && !t.fixed).reduce((sum, t) => sum + t.minutes, 0)
  return (
    <div
      className="a-week__col"
      data-today={isToday ? '' : undefined}
      data-over={over ? '' : undefined}
      data-inbox={isInbox ? '' : undefined}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('text/akyu-task')) return
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        setOver(false)
        const id = event.dataTransfer.getData('text/akyu-task')
        if (!id) return
        event.preventDefault()
        commit(isInbox ? 'Moved to the Inbox' : `Moved to ${dayLabel(day!).toLowerCase()}`, (s) => {
          const task = s.tasks.find((t) => t.id === id)
          if (!task) return s
          let next = updateTask(s.tasks, id, { day, start: isInbox ? undefined : task.start })
          // Steps go with their task.
          for (const step of s.tasks.filter((t) => t.parentId === id)) next = updateTask(next, step.id, { day })
          return { ...s, tasks: next }
        })
      }}
    >
      <header className="a-week__head">
        {isInbox ? (
          <b>Inbox</b>
        ) : (
          <>
            <b>{dayLabel(day!) === 'Today' || dayLabel(day!) === 'Tomorrow' ? dayLabel(day!) : fromKey(day!).toLocaleDateString(undefined, { weekday: 'short' })}</b>
            <span className="pixel">{shortDate(day!)}</span>
          </>
        )}
        {minutes > 0 && <span className="a-week__load pixel">{durationShort(minutes)}</span>}
      </header>
      <ul className="a-week__list">
        {tasks
          .filter((t) => !t.parentId)
          .map((task) => (
            <li
              key={task.id}
              className="a-card"
              data-done={task.done ? '' : undefined}
              data-fixed={task.fixed ? '' : undefined}
              draggable={!task.done}
              onDragStart={(event) => event.dataTransfer.setData('text/akyu-task', task.id)}
              style={{ ['--wash' as string]: task.tag ? tagColour(task.tag) : 'transparent' }}
            >
              <button type="button" className="a-tick a-tick--small" aria-pressed={task.done} aria-label={`Tick off ${task.title}`} onClick={() => toggleDone(task)} />
              <button type="button" className="a-card__title" onClick={() => openPanel('edit', { editId: task.id })}>
                <span aria-hidden="true">{task.emoji}</span> {task.title}
              </button>
              {task.start !== undefined && <span className="a-card__time pixel">{timeLabel(task.start)}</span>}
            </li>
          ))}
      </ul>
      <form
        className="a-week__add"
        onSubmit={(event) => {
          event.preventDefault()
          if (!adding.trim()) return
          addFromText(adding, day)
          setAdding('')
        }}
      >
        <input
          className="a-week__input"
          value={adding}
          onChange={(event) => setAdding(event.target.value)}
          placeholder="+ Add"
          aria-label={isInbox ? 'Add to the Inbox' : `Add to ${day ? dayLabel(day) : ''}`}
        />
      </form>
    </div>
  )
}

export function WeekView() {
  const state = useAppState()
  const ui = useUi()
  const monday = addDays(mondayOf(today()), ui.weekOffset * 7)
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const shown = visible(state.tasks)
  const inbox = shown.filter((t) => !t.day && !t.done)
  const total = days.reduce((sum, d) => sum + shown.filter((t) => t.day === d && !t.done && !t.fixed && !t.parentId).reduce((s, t) => s + t.minutes, 0), 0)
  return (
    <section className="a-pane a-pane--week" aria-labelledby="week-title">
      <header className="a-head">
        <div>
          <p className="a-head__kicker">
            {shortDate(monday)} – {shortDate(days[6])}
            {total > 0 && ` · ${durationLabel(total)} planned`}
          </p>
          <h1 id="week-title">{ui.weekOffset === 0 ? 'This week' : ui.weekOffset === 1 ? 'Next week' : ui.weekOffset === -1 ? 'Last week' : 'Week'}</h1>
        </div>
        <div className="a-head__side a-seg" role="group" aria-label="Choose a week">
          <button type="button" className="a-btn a-btn--small" aria-label="Previous week" onClick={() => setUi({ weekOffset: ui.weekOffset - 1 })}>
            ‹
          </button>
          <button type="button" className="a-btn a-btn--small" disabled={ui.weekOffset === 0} onClick={() => setUi({ weekOffset: 0 })}>
            This week
          </button>
          <button type="button" className="a-btn a-btn--small" aria-label="Next week" onClick={() => setUi({ weekOffset: ui.weekOffset + 1 })}>
            ›
          </button>
        </div>
      </header>
      <p className="a-lede">Drag tasks across the days, or in from the Inbox.</p>
      <div className="a-week">
        <WeekColumn tasks={inbox} isInbox />
        {days.map((day) => (
          <WeekColumn key={day} day={day} tasks={shown.filter((t) => t.day === day).sort(byDayOrder)} />
        ))}
      </div>
    </section>
  )
}

export function TagsView() {
  const state = useAppState()
  const [chosen, setChosen] = useState<string | null>(null)
  const shown = visible(state.tasks)
  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of shown) if (t.tag && !t.done) counts.set(t.tag, (counts.get(t.tag) ?? 0) + 1)
    for (const t of shown) if (t.tag && !counts.has(t.tag)) counts.set(t.tag, 0)
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [shown])
  const tag = chosen ?? tags[0]?.[0] ?? null
  const tagged = shown.filter((t) => t.tag === tag && !t.done && !t.parentId)
  const weekStart = mondayOf(today())
  const focusMinutes = state.sessions
    .filter((s) => s.tag === tag && s.start >= fromKey(weekStart).getTime())
    .reduce((sum, s) => sum + (s.end - s.start) / 60_000, 0)
  const groups = new Map<string, Task[]>()
  for (const t of tagged.sort((a, b) => (a.day ?? '9999') .localeCompare(b.day ?? '9999') || byDayOrder(a, b))) {
    const key = t.day ? (t.day < today() ? 'Earlier' : dayLabel(t.day)) : 'Inbox'
    groups.set(key, [...(groups.get(key) ?? []), t])
  }

  return (
    <section className="a-pane a-pane--single" aria-labelledby="tags-title">
      <header className="a-head">
        <div>
          <p className="a-head__kicker">Add #tags as you type</p>
          <h1 id="tags-title">Tags</h1>
        </div>
      </header>
      {!tags.length ? (
        <div className="a-empty">
          <GhostSprite unit={4} tone={state.settings.tone} anim="idle" />
          <p className="pixel">No tags yet.</p>
          <p className="a-empty__sub">Type a #tag in quick add, like “revise chapter 4 #study”, and it shows up here.</p>
        </div>
      ) : (
        <>
          <div className="a-tags" role="tablist" aria-label="Tags">
            {tags.map(([name, count]) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={name === tag}
                className="a-tags__tab"
                style={{ ['--wash' as string]: tagColour(name) }}
                onClick={() => setChosen(name)}
              >
                #{name} <span className="pixel">{count}</span>
              </button>
            ))}
          </div>
          {tag && (
            <p className="a-lede">
              <TagChip tag={tag} /> {tagged.length ? `${tagged.length} open` : 'Nothing open'}
              {focusMinutes >= 1 && ` · ${durationLabel(focusMinutes)} focused this week`}
            </p>
          )}
          {[...groups].map(([label, list]) => (
            <div key={label} className="a-group">
              <h2 className="a-group__title">{label}</h2>
              <TaskList tasks={list} />
            </div>
          ))}
        </>
      )}
    </section>
  )
}
