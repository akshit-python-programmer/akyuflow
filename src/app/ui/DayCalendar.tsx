/**
 * The day as a calendar. Drop a task from the list to give it a time, then
 * move or stretch the block in five-minute steps. Fixed events are drawn
 * with a stripe; the line is now.
 */

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { clockLabel, minutesOf, timeLabel, today, type DayKey } from '../model/dates'
import { commit, updateTask, useAppState } from '../model/store'
import type { Task } from '../model/types'
import { openPanel } from '../model/ui'
import { useNow } from './look'
import { tagColour } from './parts'

const PX_PER_MIN = 1.1
const STEP = 5

interface Drag {
  id: string
  mode: 'move' | 'resize'
  y0: number
  start0: number
  minutes0: number
  start: number
  minutes: number
  moved: boolean
}

/** Side-by-side lanes for blocks that overlap. */
function lanes(tasks: readonly Task[]): Map<string, { lane: number; of: number }> {
  const sorted = [...tasks].sort((a, b) => a.start! - b.start! || b.minutes - a.minutes)
  const out = new Map<string, { lane: number; of: number }>()
  let group: Task[] = []
  let groupEnd = -1
  const flush = () => {
    const ends: number[] = []
    const placed = group.map((t) => {
      let lane = ends.findIndex((end) => end <= t.start!)
      if (lane === -1) lane = ends.length
      ends[lane] = t.start! + t.minutes
      return { t, lane }
    })
    for (const { t, lane } of placed) out.set(t.id, { lane, of: ends.length })
    group = []
  }
  for (const t of sorted) {
    if (group.length && t.start! >= groupEnd) flush()
    group.push(t)
    groupEnd = Math.max(groupEnd, t.start! + t.minutes)
  }
  if (group.length) flush()
  return out
}

export function DayCalendar({ day }: { day: DayKey }) {
  const state = useAppState()
  const now = useNow(30_000)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [dropAt, setDropAt] = useState<number | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const { dayStart, dayEnd } = state.settings

  const blocks = useMemo(
    () => state.tasks.filter((t) => !t.repeat && t.day === day && t.start !== undefined && !t.parentId),
    [state.tasks, day],
  )
  const from = Math.floor(Math.min(dayStart, ...blocks.map((t) => t.start!)) / 60) * 60
  const to = Math.ceil(Math.max(dayEnd, ...blocks.map((t) => t.start! + t.minutes)) / 60) * 60
  const placed = useMemo(() => lanes(blocks), [blocks])
  const isToday = day === today()
  const nowMin = isToday ? minutesOf(now) : -1

  // Open on now (or the first block), not on midnight.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const focus = isToday ? nowMin - 60 : (blocks[0]?.start ?? dayStart) - 30
    el.scrollTop = Math.max(0, (focus - from) * PX_PER_MIN)
    // Only when the day changes, so moving a block never scrolls the calendar.
  }, [day])

  const minuteAt = (clientY: number) => {
    const box = grid.current!.getBoundingClientRect()
    const m = from + (clientY - box.top) / PX_PER_MIN
    return Math.max(from, Math.min(to - STEP, Math.round(m / STEP) * STEP))
  }

  const onBlockDown = (event: ReactPointerEvent, task: Task, mode: Drag['mode']) => {
    if (event.button !== 0 || task.done) return
    event.stopPropagation()
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    setDrag({ id: task.id, mode, y0: event.clientY, start0: task.start!, minutes0: task.minutes, start: task.start!, minutes: task.minutes, moved: false })
  }

  const onBlockMove = (event: ReactPointerEvent) => {
    if (!drag) return
    const delta = Math.round((event.clientY - drag.y0) / PX_PER_MIN / STEP) * STEP
    if (!drag.moved && Math.abs(event.clientY - drag.y0) < 4) return
    if (drag.mode === 'move') {
      const start = Math.max(from, Math.min(to - drag.minutes0, drag.start0 + delta))
      setDrag({ ...drag, start, moved: true })
    } else {
      setDrag({ ...drag, minutes: Math.max(STEP, Math.min(12 * 60, drag.minutes0 + delta)), moved: true })
    }
  }

  const onBlockUp = (task: Task) => {
    const d = drag
    setDrag(null)
    if (!d) return
    if (!d.moved) {
      openPanel('edit', { editId: task.id })
      return
    }
    if (d.mode === 'move' && d.start !== d.start0) {
      commit(`Moved ${task.title} to ${timeLabel(d.start)}`, (s) => ({ ...s, tasks: updateTask(s.tasks, task.id, { start: d.start }) }))
    } else if (d.mode === 'resize' && d.minutes !== d.minutes0) {
      commit(`${task.title} now runs to ${timeLabel(task.start! + d.minutes)}`, (s) => ({
        ...s,
        tasks: updateTask(s.tasks, task.id, { minutes: d.minutes }),
      }))
    }
  }

  const hours: number[] = []
  for (let m = from; m <= to; m += 60) hours.push(m)

  return (
    <section className="a-cal" aria-label="Today’s calendar">
      <div className="a-cal__scroll" ref={scroller}>
        <div
          ref={grid}
          className="a-cal__grid"
          style={{ height: (to - from) * PX_PER_MIN }}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes('text/akyu-task')) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            setDropAt(minuteAt(event.clientY))
          }}
          onDragLeave={() => setDropAt(null)}
          onDrop={(event) => {
            const id = event.dataTransfer.getData('text/akyu-task')
            const at = minuteAt(event.clientY)
            setDropAt(null)
            const task = state.tasks.find((t) => t.id === id)
            if (!task) return
            event.preventDefault()
            commit(`${task.title} · ${timeLabel(at)} – ${timeLabel(at + task.minutes)}`, (s) => ({
              ...s,
              tasks: updateTask(s.tasks, id, { day, start: at }),
            }))
          }}
        >
          {hours.map((m) => (
            <div key={m} className="a-cal__hour" style={{ top: (m - from) * PX_PER_MIN }}>
              <span className="pixel">{timeLabel(m)}</span>
            </div>
          ))}

          {dropAt !== null && (
            <div className="a-cal__drop" style={{ top: (dropAt - from) * PX_PER_MIN }}>
              <span className="pixel">{timeLabel(dropAt)}</span>
            </div>
          )}

          {blocks.map((task) => {
            const live = drag?.id === task.id ? drag : null
            const start = live?.start ?? task.start!
            const minutes = live?.minutes ?? task.minutes
            const lane = placed.get(task.id) ?? { lane: 0, of: 1 }
            const running = state.focus?.taskId === task.id
            const past = isToday && start + minutes <= nowMin
            return (
              <div
                key={task.id}
                className="a-block"
                data-done={task.done ? '' : undefined}
                data-fixed={task.fixed ? '' : undefined}
                data-running={running ? '' : undefined}
                data-past={past && !task.done ? '' : undefined}
                data-dragging={live?.moved ? '' : undefined}
                data-short={minutes < 45 ? '' : undefined}
                style={{
                  top: (start - from) * PX_PER_MIN,
                  height: Math.max(minutes * PX_PER_MIN - 2, 18),
                  left: `calc(3.4rem + (100% - 3.6rem) * ${lane.lane / lane.of})`,
                  width: `calc((100% - 3.6rem) / ${lane.of} - 4px)`,
                  ['--wash' as string]: task.tag ? tagColour(task.tag) : 'var(--accent-wash)',
                }}
                onPointerDown={(event) => onBlockDown(event, task, 'move')}
                onPointerMove={onBlockMove}
                onPointerUp={() => onBlockUp(task)}
                onPointerCancel={() => setDrag(null)}
                role="button"
                tabIndex={0}
                aria-label={`${task.title}, ${timeLabel(start)} to ${timeLabel(start + minutes)}${task.fixed ? ', fixed' : ''}`}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') openPanel('edit', { editId: task.id })
                  const step = event.key === 'ArrowDown' ? STEP : event.key === 'ArrowUp' ? -STEP : 0
                  if (step && !task.done) {
                    event.preventDefault()
                    const next = Math.max(from, task.start! + step)
                    commit(`Moved ${task.title} to ${timeLabel(next)}`, (s) => ({ ...s, tasks: updateTask(s.tasks, task.id, { start: next }) }), { quiet: true })
                  }
                }}
              >
                <span className="a-block__title">
                  <span aria-hidden="true">{task.emoji}</span> {task.title}
                </span>
                {minutes >= 25 && (
                  <span className="a-block__time pixel">
                    {clockLabel(start)} – {timeLabel(start + minutes)}
                  </span>
                )}
                {!task.done && (
                  <span
                    className="a-block__grip"
                    aria-hidden="true"
                    onPointerDown={(event) => onBlockDown(event, task, 'resize')}
                  />
                )}
              </div>
            )
          })}

          {isToday && nowMin >= from && nowMin <= to && (
            <div className="a-cal__now" style={{ top: (nowMin - from) * PX_PER_MIN }} aria-hidden="true" />
          )}
        </div>
      </div>
    </section>
  )
}
