/** The small pieces every view uses: a task row, quick add, a sheet, tag colours. */

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { addDays, dayLabel, durationShort, timeLabel, today, type DayKey } from '../model/dates'
import { completeParentIfAllStepsDone, startFocus } from '../model/focus'
import { describeRepeat, parseTask } from '../model/parse'
import { commit, getState, updateTask, useAppState } from '../model/store'
import { addRepeating, stepTasks, taskFrom } from '../model/tasks'
import type { Task } from '../model/types'
import { closePanel, openPanel, react, setUi, useUi } from '../model/ui'

const TAG_COLOURS = ['#a9f2dd', '#dad5ff', '#ffd9c2', '#ffc9d6', '#cfe8ff', '#fff0b8', '#d9f5c5']

export function tagColour(tag: string): string {
  let hash = 0
  for (const ch of tag) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return TAG_COLOURS[hash % TAG_COLOURS.length]
}

export function TagChip({ tag }: { tag: string }) {
  return (
    <span className="a-tag" style={{ background: tagColour(tag) }}>
      #{tag}
    </span>
  )
}

/** Ticks a task off (or back on). Finishing gets a little dance; the last one today, a big one. */
export function toggleDone(task: Task) {
  const done = !task.done
  commit(done ? `Ticked off ${task.title}` : `${task.title} is back on your list`, (s) => {
    let next = { ...s, tasks: updateTask(s.tasks, task.id, { done, doneAt: done ? Date.now() : undefined }) }
    if (done) next = completeParentIfAllStepsDone(next, task.id)
    // Ticking off the task the timer is running for ends the session.
    if (done && s.focus?.taskId === task.id && s.focus.phase !== 'break') next = { ...next, focus: null }
    return next
  })
  if (!done) return
  const day = today()
  const left = getState().tasks.filter((t) => !t.repeat && t.day === day && !t.done && !t.link).length
  react(left === 0 && task.day === day ? 'celebrateBig' : 'celebrateSmall')
}

export function TaskRow({
  task,
  steps = [],
  showDay = false,
  compact = false,
  extra,
}: {
  task: Task
  steps?: Task[]
  showDay?: boolean
  compact?: boolean
  /** More buttons for this view (the Inbox's Today and Tomorrow). */
  extra?: ReactNode
}) {
  const ui = useUi()
  const state = useAppState()
  const [open, setOpen] = useState(true)
  const running = state.focus?.taskId === task.id && state.focus.phase !== 'break'
  const pattern = task.repeatOf ? state.tasks.find((t) => t.id === task.repeatOf) : undefined
  const doneSteps = steps.filter((s) => s.done).length

  return (
    <li
      className="a-task"
      data-done={task.done ? '' : undefined}
      data-running={running ? '' : undefined}
      data-selected={ui.selectedId === task.id ? '' : undefined}
      draggable={!task.done}
      onDragStart={(event) => {
        event.dataTransfer.setData('text/akyu-task', task.id)
        event.dataTransfer.effectAllowed = 'move'
      }}
      onFocus={() => setUi({ selectedId: task.id })}
    >
      <div className="a-task__row">
        <button
          type="button"
          className="a-tick"
          aria-pressed={task.done}
          aria-label={task.done ? `Mark ${task.title} not done` : `Tick off ${task.title}`}
          onClick={() => toggleDone(task)}
        />
        <span className="a-task__emoji" aria-hidden="true">
          {task.emoji}
        </span>
        <button
          type="button"
          className="a-task__title"
          data-task={task.id}
          onClick={() => openPanel('edit', { editId: task.id })}
        >
          {task.title}
          {steps.length > 0 && (
            <span className="a-task__count">
              {doneSteps}/{steps.length}
            </span>
          )}
        </button>
        <span className="a-task__meta">
          {task.link && (
            <a className="a-task__link" href={task.link} target="_blank" rel="noopener noreferrer" aria-label="Open the parked page">
              ↗
            </a>
          )}
          {pattern?.repeat && (
            <span className="a-task__repeat" title={`Repeats ${describeRepeat(pattern.repeat)}`} aria-label="Repeats">
              ↻
            </span>
          )}
          {task.tag && !compact && <TagChip tag={task.tag} />}
          {showDay && task.day && <span className="a-task__when">{dayLabel(task.day)}</span>}
          <span className="a-task__when pixel">
            {task.start !== undefined ? timeLabel(task.start) : durationShort(task.minutes)}
          </span>
        </span>
        {!task.done && (
          <span className="a-task__actions">
            {extra}
            {steps.length > 0 && (
              <button
                type="button"
                className="a-icon"
                aria-expanded={open}
                aria-label={open ? 'Hide steps' : 'Show steps'}
                onClick={() => setOpen((o) => !o)}
              >
                {open ? '▾' : '▸'}
              </button>
            )}
            {!task.parentId && steps.length === 0 && !compact && (
              <button
                type="button"
                className="a-icon"
                title="Break it into steps"
                aria-label={`Break ${task.title} into steps`}
                onClick={() => breakIntoSteps(task)}
              >
                ✦
              </button>
            )}
            <button
              type="button"
              className="a-icon a-icon--play"
              title={running ? 'Running' : 'Start the timer (S)'}
              aria-label={running ? `${task.title} is running` : `Start ${task.title}`}
              disabled={running}
              onClick={() => startFocus({ taskId: task.id })}
            >
              ▶
            </button>
          </span>
        )}
      </div>
      {steps.length > 0 && open && (
        <ul className="a-steps">
          {steps.map((step) => (
            <TaskRow key={step.id} task={step} compact />
          ))}
        </ul>
      )}
    </li>
  )
}

export function breakIntoSteps(task: Task) {
  commit(`Broke ${task.title} into steps`, (s) => ({ ...s, tasks: [...s.tasks, ...stepTasks(task, s.tasks)] }))
  react('celebrateSmall')
}

/** A list of tasks with their steps tucked under them. */
export function TaskList({
  tasks,
  showDay = false,
  empty,
  extra,
}: {
  tasks: Task[]
  showDay?: boolean
  empty?: ReactNode
  extra?: (task: Task) => ReactNode
}) {
  const state = useAppState()
  const roots = tasks.filter((t) => !t.parentId || !tasks.some((p) => p.id === t.parentId))
  if (!roots.length) return empty ? <>{empty}</> : null
  return (
    <ul className="a-list">
      {roots.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          showDay={showDay}
          extra={extra?.(task)}
          steps={state.tasks.filter((t) => t.parentId === task.id).sort((a, b) => a.order - b.order)}
        />
      ))}
    </ul>
  )
}

/** Shows how quick add read what you typed, before you press Enter. */
function preview(text: string, fallbackDay: DayKey | undefined): string[] {
  if (!text.trim()) return []
  const p = parseTask(text, today())
  const bits: string[] = [`${p.emoji} ${p.title}`]
  const day = p.day ?? fallbackDay
  if (p.repeat) bits.push(`↻ ${describeRepeat(p.repeat)}`)
  else bits.push(day ? dayLabel(day) : 'Inbox')
  if (p.start !== undefined) bits.push(timeLabel(p.start))
  if (p.by !== undefined) bits.push(`by ${timeLabel(p.by)}`)
  if (p.minutes) bits.push(durationShort(p.minutes))
  if (p.tag) bits.push(`#${p.tag}`)
  return bits
}

export function addFromText(text: string, fallbackDay: DayKey | undefined) {
  const parsed = parseTask(text, today())
  if (parsed.repeat) {
    commit(`Added ${parsed.title}, ${describeRepeat(parsed.repeat)}`, () => addRepeating(parsed, fallbackDay ?? today()))
    return
  }
  commit(`Added ${parsed.title}`, (s) => ({ ...s, tasks: [...s.tasks, taskFrom(parsed, s.tasks, fallbackDay)] }), { quiet: true })
}

export function QuickAdd({ day, placeholder }: { day?: DayKey; placeholder?: string }) {
  const [text, setText] = useState('')
  const ref = useRef<HTMLInputElement>(null)
  const bits = useMemo(() => preview(text, day), [text, day])
  return (
    <form
      className="a-quick"
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim()) return
        addFromText(text, day)
        setText('')
      }}
    >
      <span className="a-quick__plus" aria-hidden="true">
        +
      </span>
      <input
        ref={ref}
        id={day === today() ? 'quick-add' : undefined}
        className="a-quick__input"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder ?? 'Add a task… try “call mum tmr 6pm #family”'}
        aria-label="Add a task"
        autoComplete="off"
        enterKeyHint="done"
      />
      {bits.length > 0 && (
        <p className="a-quick__preview" aria-live="polite">
          {bits.map((bit) => (
            <span key={bit}>{bit}</span>
          ))}
        </p>
      )}
    </form>
  )
}

/** A modal sheet: closes on Escape and on a click outside. */
export function Sheet({
  title,
  children,
  onClose = closePanel,
  wide = false,
  className = '',
}: {
  title: string
  children: ReactNode
  onClose?: () => void
  wide?: boolean
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const first = ref.current?.querySelector<HTMLElement>('[autofocus], input, textarea, button:not(.a-sheet__close)')
    first?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [onClose])
  return (
    <div
      className="a-scrim"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div ref={ref} className={`a-sheet ${wide ? 'a-sheet--wide' : ''} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="a-sheet__head">
          <h2>{title}</h2>
          <button type="button" className="a-sheet__close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        {children}
      </div>
    </div>
  )
}

export function dayOptions(from: DayKey = today(), count = 14): Array<{ value: DayKey; label: string }> {
  return Array.from({ length: count }, (_, i) => {
    const value = addDays(from, i)
    return { value, label: dayLabel(value) }
  })
}
