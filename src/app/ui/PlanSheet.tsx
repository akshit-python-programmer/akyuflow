/**
 * Plan my day: say or type what the day holds. Akyu fits it around your
 * fixed events and deadlines, puts the first step first, and shows you the
 * plan before anything changes.
 */

import { useRef, useState } from 'react'
import { GhostSprite } from '../../ghost/GhostSprite'
import { addDays, durationShort, nowMinutes, timeLabel, today, dayLabel, type DayKey } from '../model/dates'
import { startFocus } from '../model/focus'
import { planDay, type DayPlan } from '../model/planner'
import { commit, getState, newId, nextOrder, useAppState } from '../model/store'
import type { Task } from '../model/types'
import { closePanel, react, useUi } from '../model/ui'
import { canListen, listen } from '../model/voice'
import { Sheet } from './parts'

export const EXAMPLES = [
  'Report first, then emails, slides by 4, gym at 6',
  'Inbox, then design review at 11, write proposal by 3, team call at 4',
  'Laundry, study for the exam by 2, lunch at 1, call mum at 6',
] as const

/** Adds a plan's tasks and returns the first one with a time today. */
export function applyPlan(plan: DayPlan, day: DayKey): Task | undefined {
  let first: Task | undefined
  commit(`Planned ${plan.items.length} ${plan.items.length === 1 ? 'thing' : 'things'}`, (s) => {
    let order = nextOrder(s.tasks)
    const added: Task[] = plan.items.map((item) => ({
      id: newId(),
      title: item.title,
      emoji: item.emoji,
      tag: item.tag,
      minutes: item.minutes,
      day: item.day,
      start: item.start,
      fixed: item.fixed || undefined,
      done: false,
      createdAt: Date.now(),
      order: order++,
    }))
    first = added.filter((t) => t.day === day && t.start !== undefined && !t.fixed).sort((a, b) => a.start! - b.start!)[0]
    return { ...s, tasks: [...s.tasks, ...added] }
  })
  react('celebrateSmall')
  return first
}

export function PlanInput({
  onPlanned,
  autoFocus = true,
  day,
  seed = '',
}: {
  onPlanned: (plan: DayPlan) => void
  autoFocus?: boolean
  day: DayKey
  seed?: string
}) {
  const [text, setText] = useState(seed)
  const [listening, setListening] = useState(false)
  const [problem, setProblem] = useState('')
  const stop = useRef<(() => void) | null>(null)

  const plan = (value = text) => {
    const s = getState()
    const result = planDay(value, {
      tasks: s.tasks,
      day,
      from: day === today() ? Math.max(nowMinutes(), s.settings.dayStart) : s.settings.dayStart,
      dayEnd: s.settings.dayEnd,
    })
    if (!result || !result.items.length) {
      setProblem('Tell me a few things, separated by commas: “report, emails, gym at 6”.')
      return
    }
    setProblem('')
    onPlanned(result)
  }

  return (
    <form
      className="a-plan__form"
      onSubmit={(event) => {
        event.preventDefault()
        plan()
      }}
    >
      <label className="sr-only" htmlFor="plan-text">
        What does the day hold?
      </label>
      <div className="a-plan__field">
        <textarea
          id="plan-text"
          className="a-input a-plan__text"
          rows={3}
          value={text}
          autoFocus={autoFocus}
          placeholder="Say or type what the day holds, in any order. “Report first, then emails, slides by 4, gym at 6”"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              plan()
            }
          }}
        />
        {canListen() && (
          <button
            type="button"
            className="a-mic"
            data-on={listening ? '' : undefined}
            aria-label={listening ? 'Stop listening' : 'Say it'}
            onClick={() => {
              if (listening) return stop.current?.()
              setListening(true)
              stop.current = listen(
                {
                  onPartial: setText,
                  onFinal: (final) => {
                    setText(final)
                    plan(final)
                  },
                  onEnd: () => setListening(false),
                  onError: setProblem,
                },
                { privateMode: getState().settings.privateVoice },
              )
            }}
          >
            <span className="a-mic__wave" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          </button>
        )}
      </div>
      <div className="a-plan__examples">
        <span className="a-soft">Try:</span>
        {EXAMPLES.map((example) => (
          <button key={example} type="button" className="a-chipbtn" onClick={() => setText(example)}>
            {example}
          </button>
        ))}
      </div>
      {problem && <p className="a-plan__problem">{problem}</p>}
      <div className="a-sheet__actions">
        <button type="submit" className="a-btn a-btn--primary" disabled={!text.trim()}>
          Plan it
        </button>
      </div>
    </form>
  )
}

export function PlanPreview({ plan, day }: { plan: DayPlan; day: DayKey }) {
  const tone = useAppState().settings.tone
  return (
    <div className="a-plan__preview">
      <div className="a-plan__say">
        <GhostSprite unit={2} tone={tone} anim="talkLoop" mood="happy" />
        <p className="pixel">{plan.summary}</p>
      </div>
      <ol className="a-plan__list">
        {plan.items.map((item) => (
          <li key={item.key} data-late={item.late ? '' : undefined} data-fixed={item.fixed ? '' : undefined}>
            <span className="a-plan__time pixel">
              {item.start !== undefined && item.day === day ? timeLabel(item.start) : dayLabel(item.day)}
            </span>
            <span aria-hidden="true">{item.emoji}</span>
            <span className="a-plan__title">
              {item.title}
              {item.fixed && <span className="a-plan__flag">fixed</span>}
              {item.late && <span className="a-plan__flag a-plan__flag--late">past its deadline</span>}
              {item.spilled && <span className="a-plan__flag">no room today</span>}
            </span>
            <span className="a-plan__len pixel">{durationShort(item.minutes)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function PlanSheet() {
  const ui = useUi()
  const [day, setDay] = useState<DayKey>(today())
  const [plan, setPlan] = useState<DayPlan | null>(null)

  return (
    <Sheet title="Plan my day" wide>
      {!plan ? (
        <>
          <div className="a-seg a-plan__day" role="radiogroup" aria-label="Which day">
            {[today(), addDays(today(), 1)].map((d) => (
              <button key={d} type="button" role="radio" aria-checked={day === d} className="a-segbtn" onClick={() => setDay(d)}>
                {dayLabel(d)}
              </button>
            ))}
          </div>
          <PlanInput day={day} onPlanned={setPlan} seed={ui.planSeed} />
        </>
      ) : (
        <>
          <PlanPreview plan={plan} day={day} />
          <p className="a-soft a-plan__note">Nothing changes until you press Apply. One Undo takes it all back.</p>
          <div className="a-sheet__actions">
            <button
              type="button"
              className="a-btn a-btn--primary"
              onClick={() => {
                const first = applyPlan(plan, day)
                closePanel()
                if (first && day === today()) startFocus({ taskId: first.id })
              }}
            >
              {day === today() ? 'Apply and start' : 'Apply'}
            </button>
            {day === today() && (
              <button
                type="button"
                className="a-btn"
                onClick={() => {
                  applyPlan(plan, day)
                  closePanel()
                }}
              >
                Apply
              </button>
            )}
            <button type="button" className="a-btn" onClick={() => setPlan(null)}>
              Change it
            </button>
          </div>
        </>
      )}
    </Sheet>
  )
}
