/** Editing one task: its name, icon, tag, day and time, length, repeat, notes. */

import { useState } from 'react'
import { addDays, durationLabel, fromInputTime, today, toInputTime, type DayKey } from '../model/dates'
import { startFocus } from '../model/focus'
import { describeRepeat } from '../model/parse'
import { commit, getState, newId, removeTask, updateTask, useAppState } from '../model/store'
import { materializeRepeats } from '../model/tasks'
import type { Repeat, Task } from '../model/types'
import { closePanel, useUi } from '../model/ui'
import { breakIntoSteps, Sheet } from './parts'

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

type RepeatChoice = 'none' | Repeat['kind']

function saveRepeat(task: Task, choice: RepeatChoice, days: number[]) {
  const state = getState()
  const pattern = task.repeatOf ? state.tasks.find((t) => t.id === task.repeatOf) : undefined
  if (choice === 'none') {
    if (!pattern) return
    // Stop repeating: the pattern goes, and so do copies that haven't happened yet (this one stays).
    commit(`${task.title} no longer repeats`, (s) => ({
      ...s,
      tasks: s.tasks
        .filter((t) => t.id !== pattern.id && !(t.repeatOf === pattern.id && t.id !== task.id && !t.done && (t.day ?? '') > today()))
        .map((t) => (t.id === task.id ? { ...t, repeatOf: undefined } : t)),
    }))
    return
  }
  const repeat: Repeat = {
    kind: choice,
    days: choice === 'daily' ? [0, 1, 2, 3, 4, 5, 6] : choice === 'weekdays' ? [1, 2, 3, 4, 5] : days.length ? days : [new Date().getDay()],
  }
  if (pattern) {
    if (JSON.stringify(pattern.repeat) === JSON.stringify(repeat)) return
    commit(`${task.title} repeats ${describeRepeat(repeat)}`, (s) => {
      // Future copies are made again for the new days.
      const kept = s.tasks.filter((t) => !(t.repeatOf === pattern.id && t.id !== task.id && !t.done && (t.day ?? '') > today()))
      const made = { ...s.made, [pattern.id]: (s.made[pattern.id] ?? []).filter((d) => d <= today()) }
      return materializeRepeats({ ...s, made, tasks: updateTask(kept, pattern.id, { repeat }) })
    })
    return
  }
  const id = newId()
  commit(`${task.title} repeats ${describeRepeat(repeat)}`, (s) => {
    const fresh: Task = { ...task, id, repeat, done: false, doneAt: undefined, day: task.day ?? today(), parentId: undefined }
    const made = { ...s.made, [id]: task.day ? [task.day] : [] }
    return materializeRepeats({ ...s, made, tasks: [...updateTask(s.tasks, task.id, { repeatOf: id }), fresh] })
  })
}

export function TaskEditor() {
  const ui = useUi()
  const state = useAppState()
  const task = state.tasks.find((t) => t.id === ui.editId)
  const pattern = task?.repeatOf ? state.tasks.find((t) => t.id === task.repeatOf) : undefined
  const [draft, setDraft] = useState<Task | undefined>(task)
  const [repeat, setRepeat] = useState<RepeatChoice>(pattern?.repeat?.kind ?? 'none')
  const [repeatDays, setRepeatDays] = useState<number[]>(pattern?.repeat?.days ?? [])
  if (!task || !draft) return null
  const set = (patch: Partial<Task>) => setDraft({ ...draft, ...patch })
  const steps = state.tasks.filter((t) => t.parentId === task.id)

  const save = () => {
    const changed = (Object.keys(draft) as Array<keyof Task>).some((k) => draft[k] !== task[k])
    if (changed) {
      const clean = { ...draft, title: draft.title.trim() || task.title, tag: draft.tag?.replace(/^#/, '').trim().toLowerCase() || undefined }
      commit(`Saved ${clean.title}`, (s) => {
        let tasks = updateTask(s.tasks, task.id, clean)
        // Steps follow their task to another day.
        if (clean.day !== task.day) for (const step of steps) tasks = updateTask(tasks, step.id, { day: clean.day })
        return { ...s, tasks }
      }, { quiet: true })
    }
    saveRepeat({ ...task, ...draft }, repeat, repeatDays)
    closePanel()
  }

  const day = (value: DayKey | undefined) => set({ day: value, start: value ? draft.start : undefined })

  return (
    <Sheet title="Task" onClose={save}>
      <form
        className="a-edit"
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
      >
        <div className="a-edit__title">
          <label className="sr-only" htmlFor="edit-emoji">
            Icon
          </label>
          <input
            id="edit-emoji"
            className="a-input a-edit__emoji"
            value={draft.emoji}
            maxLength={8}
            onChange={(e) => set({ emoji: e.target.value || '📝' })}
          />
          <label className="sr-only" htmlFor="edit-title">
            Name
          </label>
          <input id="edit-title" className="a-input" value={draft.title} onChange={(e) => set({ title: e.target.value })} autoFocus />
        </div>

        <div className="a-edit__grid">
          <label>
            <span>Day</span>
            <input
              type="date"
              className="a-input"
              value={draft.day ?? ''}
              onChange={(e) => day(e.target.value || undefined)}
            />
          </label>
          <div className="a-edit__chips">
            <button type="button" className="a-chipbtn" aria-pressed={draft.day === today()} onClick={() => day(today())}>
              Today
            </button>
            <button type="button" className="a-chipbtn" aria-pressed={draft.day === addDays(today(), 1)} onClick={() => day(addDays(today(), 1))}>
              Tomorrow
            </button>
            <button type="button" className="a-chipbtn" aria-pressed={!draft.day} onClick={() => day(undefined)}>
              Inbox
            </button>
          </div>
          <label>
            <span>Time</span>
            <span className="a-row">
              <input
                type="time"
                className="a-input"
                step={300}
                disabled={!draft.day}
                value={draft.start !== undefined ? toInputTime(draft.start) : ''}
                onChange={(e) => set({ start: fromInputTime(e.target.value) })}
              />
              {draft.start !== undefined && (
                <button type="button" className="a-link" onClick={() => set({ start: undefined, fixed: undefined })}>
                  No time
                </button>
              )}
            </span>
          </label>
          <label>
            <span>Length</span>
            <span className="a-row">
              <input
                type="number"
                className="a-input a-input--num"
                min={5}
                max={720}
                step={5}
                value={draft.minutes}
                onChange={(e) => set({ minutes: Math.max(5, Math.min(720, Number(e.target.value) || 5)) })}
              />
              <span className="a-soft">min</span>
            </span>
          </label>
          <div className="a-edit__chips">
            {[15, 30, 45, 60, 90].map((m) => (
              <button key={m} type="button" className="a-chipbtn" aria-pressed={draft.minutes === m} onClick={() => set({ minutes: m })}>
                {durationLabel(m)}
              </button>
            ))}
          </div>
          <label>
            <span>Tag</span>
            <input className="a-input" value={draft.tag ?? ''} placeholder="work" onChange={(e) => set({ tag: e.target.value })} />
          </label>
        </div>

        {draft.start !== undefined && (
          <label className="a-check">
            <input type="checkbox" checked={!!draft.fixed} onChange={(e) => set({ fixed: e.target.checked || undefined })} />
            <span>
              <b>Fixed time.</b> A meeting or class: replanning goes around it, never moves it.
            </span>
          </label>
        )}

        {!task.parentId && (
          <fieldset className="a-edit__repeat">
            <legend>Repeats</legend>
            <div className="a-seg" role="radiogroup" aria-label="Repeats">
              {(
                [
                  ['none', 'Never'],
                  ['daily', 'Every day'],
                  ['weekdays', 'Weekdays'],
                  ['days', 'Pick days'],
                ] as const
              ).map(([value, label]) => (
                <button key={value} type="button" role="radio" aria-checked={repeat === value} className="a-segbtn" onClick={() => setRepeat(value)}>
                  {label}
                </button>
              ))}
            </div>
            {repeat === 'days' && (
              <div className="a-edit__days" role="group" aria-label="Days">
                {DAY_LETTERS.map((letter, i) => (
                  <button
                    key={i}
                    type="button"
                    className="a-daybtn"
                    aria-label={DAY_NAMES[i]}
                    aria-pressed={repeatDays.includes(i)}
                    onClick={() => setRepeatDays((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i].sort()))}
                  >
                    {letter}
                  </button>
                ))}
              </div>
            )}
            {repeat !== 'none' && <p className="a-soft">Each copy appears on its day, two weeks ahead.</p>}
          </fieldset>
        )}

        <label className="a-edit__notes">
          <span>Notes</span>
          <textarea
            className="a-input"
            rows={3}
            value={draft.notes ?? ''}
            placeholder="Anything to remember. Select text and press Ctrl+Shift+; to tidy it."
            onChange={(e) => set({ notes: e.target.value })}
          />
        </label>
        {draft.link && (
          <p>
            <a className="a-link" href={draft.link} target="_blank" rel="noopener noreferrer">
              Open the parked page ↗
            </a>
          </p>
        )}

        <div className="a-sheet__actions">
          <button type="submit" className="a-btn a-btn--primary">
            Save
          </button>
          {!task.done && (
            <button
              type="button"
              className="a-btn"
              onClick={() => {
                save()
                startFocus({ taskId: task.id })
              }}
            >
              ▶ Start
            </button>
          )}
          {!task.parentId && !steps.length && !task.done && (
            <button
              type="button"
              className="a-btn"
              onClick={() => {
                save()
                breakIntoSteps(getState().tasks.find((t) => t.id === task.id) ?? task)
              }}
            >
              ✦ Break into steps
            </button>
          )}
          <button
            type="button"
            className="a-btn a-btn--danger"
            onClick={() => {
              commit(`Deleted ${task.title}`, (s) => ({ ...s, tasks: removeTask(s.tasks, task.id) }))
              closePanel()
            }}
          >
            Delete
          </button>
        </div>
      </form>
    </Sheet>
  )
}
