/** Search (Ctrl+K), the keyboard sheet, the bar with Undo, and the first-run welcome. */

import { useMemo, useState } from 'react'
import { GhostSprite } from '../../ghost/GhostSprite'
import { dayLabel, today } from '../model/dates'
import { nextUp, startBreak, startFocus } from '../model/focus'
import type { DayPlan } from '../model/planner'
import { getState, hideToast, setState, undo, useAppState, useToast, visible } from '../model/store'
import { closePanel, go, openPanel, setUi, type View } from '../model/ui'
import { applyPlan, PlanInput, PlanPreview } from './PlanSheet'
import { Sheet } from './parts'
import { canFloat, openFloating } from './pip'

interface Result {
  key: string
  icon: string
  label: string
  hint?: string
  run(): void
}

const VIEWS: ReadonlyArray<readonly [View, string, string]> = [
  ['today', 'Today', '☀️'],
  ['inbox', 'Inbox', '📥'],
  ['week', 'Week', '🗓️'],
  ['tags', 'Tags', '#'],
  ['recap', 'Recap', '📈'],
  ['settings', 'Settings', '⚙️'],
]

export function SearchPalette() {
  const state = useAppState()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)

  const results = useMemo<Result[]>(() => {
    const q = query.trim().toLowerCase()
    const commands: Result[] = [
      { key: 'plan', icon: '🗒️', label: 'Plan my day', run: () => openPanel('plan') },
      { key: 'talk', icon: '💬', label: 'Talk to Akyu', hint: 'Ctrl+Shift+Space', run: () => openPanel('talk') },
      { key: 'write', icon: '✍️', label: 'Fix my message', hint: 'Ctrl+Shift+;', run: () => openPanel('write') },
      {
        key: 'next',
        icon: '▶',
        label: 'Start the next task',
        hint: 'S',
        run: () => {
          const next = nextUp(getState())
          closePanel()
          startFocus(next ? { taskId: next.id } : {})
        },
      },
      ...[5, 10, 15].map((m) => ({ key: `break${m}`, icon: '☕', label: `Take a ${m}-minute break`, run: () => (closePanel(), startBreak(m)) })),
      ...VIEWS.map(([view, label, icon]) => ({ key: `go-${view}`, icon, label: `Go to ${label}`, run: () => (closePanel(), go(view)) })),
      { key: 'undo', icon: '↶', label: 'Undo the last change', hint: 'Ctrl+Z', run: () => (closePanel(), undo()) },
      { key: 'keys', icon: '⌨️', label: 'Keyboard shortcuts', hint: '?', run: () => openPanel('help') },
      ...(canFloat() ? [{ key: 'float', icon: '🪟', label: 'Float Akyu above other windows', run: () => (closePanel(), void openFloating()) }] : []),
    ]
    const tasks: Result[] = visible(state.tasks)
      .filter((t) => !q || `${t.title} ${t.tag ?? ''} ${t.notes ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => Number(a.done) - Number(b.done) || (b.day ?? '').localeCompare(a.day ?? ''))
      .slice(0, q ? 12 : 5)
      .map((t) => ({
        key: t.id,
        icon: t.emoji,
        label: t.title,
        hint: `${t.done ? 'Done · ' : ''}${t.day ? dayLabel(t.day) : 'Inbox'}${t.tag ? ` · #${t.tag}` : ''}`,
        run: () => {
          go(t.day === today() ? 'today' : t.day ? 'week' : 'inbox')
          openPanel('edit', { editId: t.id })
        },
      }))
    const notes: Result[] = q
      ? state.notes
          .filter((n) => n.text.toLowerCase().includes(q))
          .slice(0, 3)
          .map((n) => ({ key: n.id, icon: '🗒️', label: n.text, hint: 'Note', run: () => (closePanel(), go('settings')) }))
      : []
    const matching = commands.filter((c) => !q || c.label.toLowerCase().includes(q))
    return q ? [...tasks, ...notes, ...matching] : [...matching.slice(0, 5), ...tasks]
  }, [query, state.tasks, state.notes])

  const pick = Math.min(index, Math.max(0, results.length - 1))

  return (
    <Sheet title="Search" className="a-search">
      <input
        className="a-input a-search__input"
        value={query}
        autoFocus
        placeholder="Search tasks and notes, or type a command"
        aria-label="Search"
        aria-activedescendant={results[pick] ? `r-${results[pick].key}` : undefined}
        onChange={(e) => {
          setQuery(e.target.value)
          setIndex(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setIndex((i) => Math.min(results.length - 1, i + 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setIndex((i) => Math.max(0, i - 1))
          } else if (e.key === 'Enter') {
            e.preventDefault()
            results[pick]?.run()
          }
        }}
      />
      <ul className="a-search__list" role="listbox" aria-label="Results">
        {results.map((r, i) => (
          <li key={r.key} id={`r-${r.key}`} role="option" aria-selected={i === pick}>
            <button type="button" onClick={r.run} onPointerMove={() => setIndex(i)}>
              <span className="a-search__icon" aria-hidden="true">
                {r.icon}
              </span>
              <span className="a-search__label">{r.label}</span>
              {r.hint && <span className="a-search__hint">{r.hint}</span>}
            </button>
          </li>
        ))}
        {!results.length && <li className="a-soft a-search__none">Nothing matches “{query}”.</li>}
      </ul>
    </Sheet>
  )
}

const KEYS: ReadonlyArray<readonly [string, string]> = [
  ['Ctrl+Shift+Space', 'Talk to Akyu'],
  ['Ctrl+Shift+;', 'Fix my message (select words in any box first)'],
  ['Ctrl+K or Ctrl+F', 'Search tasks and notes, run a command'],
  ['N', 'Add a task'],
  ['P', 'Plan my day'],
  ['S', 'Start the selected task, or the next one'],
  ['Space', 'Pause or resume the timer'],
  ['D', 'Tick off the selected task'],
  ['B', 'Take a 5-minute break'],
  ['Ctrl+Z', 'Undo the last change'],
  ['1 – 6', 'Today, Inbox, Week, Tags, Recap, Settings'],
  ['↑ ↓', 'Move between tasks'],
  ['?', 'This list'],
]

export function HelpSheet() {
  return (
    <Sheet title="Keyboard shortcuts">
      <dl className="a-keys">
        {KEYS.map(([key, what]) => (
          <div key={key}>
            <dt>
              {key.split(' or ').map((k, i) => (
                <span key={k}>
                  {i > 0 && ' or '}
                  <kbd className="a-kbd">{k}</kbd>
                </span>
              ))}
            </dt>
            <dd>{what}</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  )
}

export function ToastBar() {
  const toast = useToast()
  if (!toast) return null
  return (
    <div className="a-toast" role="status" key={toast.n}>
      <span>{toast.text}</span>
      {toast.undoable && (
        <button
          type="button"
          onClick={() => {
            hideToast()
            undo()
          }}
        >
          Undo
        </button>
      )}
    </div>
  )
}

/** A few short screens, then your first focus timer is running. That’s the whole setup. */
export function Welcome() {
  const state = useAppState()
  const [step, setStep] = useState(0)
  const [plan, setPlan] = useState<DayPlan | null>(null)
  const settings = state.settings
  const finish = () => setState((s) => ({ ...s, settings: { ...s.settings, onboarded: true } }))

  return (
    <div className="a-welcome" role="dialog" aria-modal="true" aria-label="Welcome to Akyu">
      <div className="a-welcome__card">
        <div className="a-welcome__ghost">
          <GhostSprite
            unit={step === 2 && plan ? 3 : 5}
            tone={settings.tone}
            anim={step === 0 ? 'nudge1' : step === 2 && plan ? 'celebrateMedium' : 'idle'}
            then="idle"
            playKey={step}
            mood={step === 0 ? 'happy' : 'idle'}
          />
        </div>

        {step === 0 && (
          <>
            <p className="a-welcome__line pixel">Hi, I’m Akyu.</p>
            <p className="a-welcome__text">
              A tiny ghost that keeps time where you can see it. Tell me your day and I’ll plan it, then I’ll be your timer, kindly bring you
              back when you drift, and tidy your messages.
            </p>
            <div className="a-sheet__actions">
              <button type="button" className="a-btn a-btn--primary" autoFocus onClick={() => setStep(1)}>
                Hi, Akyu
              </button>
            </div>
          </>
        )}

        {step === 1 && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setStep(2)
            }}
          >
            <p className="a-welcome__line pixel">What should I call you?</p>
            <input
              className="a-input"
              value={settings.name}
              maxLength={24}
              autoFocus
              placeholder="Your first name (optional)"
              aria-label="Your name"
              onChange={(e) => setState((s) => ({ ...s, settings: { ...s.settings, name: e.target.value } }))}
            />
            <p className="a-welcome__text">Pick my colour:</p>
            <div className="a-row a-welcome__tones">
              {(['mint', 'peach', 'lilac'] as const).map((tone) => (
                <button
                  key={tone}
                  type="button"
                  className="a-tonebtn"
                  aria-pressed={settings.tone === tone}
                  onClick={() => setState((s) => ({ ...s, settings: { ...s.settings, tone } }))}
                >
                  <GhostSprite unit={1} tone={tone} />
                  <span>{tone[0].toUpperCase() + tone.slice(1)}</span>
                </button>
              ))}
            </div>
            <div className="a-sheet__actions">
              <button type="submit" className="a-btn a-btn--primary">
                Next
              </button>
            </div>
          </form>
        )}

        {step === 2 && !plan && (
          <>
            <p className="a-welcome__line pixel">Tell me your day{settings.name ? `, ${settings.name}` : ''}.</p>
            <p className="a-welcome__text">Say or type what today holds, in any order. I’ll fit it around fixed times and deadlines.</p>
            <PlanInput day={today()} onPlanned={setPlan} />
            <button type="button" className="a-link a-welcome__skip" onClick={finish}>
              Skip for now
            </button>
          </>
        )}

        {step === 2 && plan && (
          <>
            <PlanPreview plan={plan} day={today()} />
            <div className="a-sheet__actions">
              <button
                type="button"
                className="a-btn a-btn--primary"
                autoFocus
                onClick={() => {
                  const first = applyPlan(plan, today())
                  finish()
                  if (first) startFocus({ taskId: first.id })
                  else setUi({ view: 'today' })
                }}
              >
                Looks good, start
              </button>
              <button type="button" className="a-btn" onClick={() => setPlan(null)}>
                Change it
              </button>
            </div>
          </>
        )}

        <ol className="a-welcome__dots" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <li key={i} data-on={i <= step ? '' : undefined} />
          ))}
        </ol>
      </div>
    </div>
  )
}
