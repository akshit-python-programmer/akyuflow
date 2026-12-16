/**
 * Akyu on the web: the planner, with the ghost living on top of it.
 *
 * The rail holds the views (Today, Inbox, Week, Tags, Recap, Settings) and
 * the running timer. The engine ticks once a second for time's up, breaks,
 * reminders and the drift nudge, and the keyboard reaches everything.
 */

import { useEffect, type ReactNode } from 'react'
import { GhostSprite } from '../../ghost/GhostSprite'
import { clock, today } from '../model/dates'
import {
  endBreak,
  finishFocus,
  nextUp,
  remainingSec,
  startBreak,
  startFocus,
  stopFocus,
  tick,
  togglePause,
  watchDrift,
} from '../model/focus'
import { getState, undo, useAppState, visible } from '../model/store'
import { housekeeping } from '../model/tasks'
import { dismiss, getUi, go, openPanel, setUi, useUi, type View } from '../model/ui'
import { Ghost } from './Ghost'
import { useNow } from './look'
import { HelpSheet, SearchPalette, ToastBar, Welcome } from './misc'
import { toggleDone } from './parts'
import { syncFloatingTheme } from './pip'
import { PlanSheet } from './PlanSheet'
import { RecapView } from './RecapView'
import { SettingsView } from './SettingsView'
import { TalkPanel } from './TalkPanel'
import { TaskEditor } from './TaskEditor'
import { InboxView, TagsView, TodayView, WeekView } from './views'
import { WritePanel } from './WritePanel'

const NAV: ReadonlyArray<{ view: View; label: string; icon: string; key: string }> = [
  { view: 'today', label: 'Today', icon: '☀️', key: '1' },
  { view: 'inbox', label: 'Inbox', icon: '📥', key: '2' },
  { view: 'week', label: 'Week', icon: '🗓️', key: '3' },
  { view: 'tags', label: 'Tags', icon: '#', key: '4' },
  { view: 'recap', label: 'Recap', icon: '📈', key: '5' },
  { view: 'settings', label: 'Settings', icon: '⚙️', key: '6' },
]

/** Light, dark or the system's choice, the accent, and the picture behind the panels. */
function useTheme() {
  const { theme, accent, wallpaper } = useAppState().settings
  useEffect(() => {
    const html = document.documentElement
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      html.dataset.theme = theme === 'system' ? (query.matches ? 'dark' : 'light') : theme
      html.style.setProperty('--accent', accent)
      html.style.setProperty('--wallpaper', wallpaper ? `url("${wallpaper}")` : 'none')
      html.toggleAttribute('data-picture', !!wallpaper)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', html.dataset.theme === 'dark' ? '#14122e' : '#f4f3fb')
      syncFloatingTheme()
    }
    apply()
    query.addEventListener('change', apply)
    return () => query.removeEventListener('change', apply)
  }, [theme, accent, wallpaper])
}

/** The once-a-second engine, the daily housekeeping, and the drift watch. */
function useEngine() {
  useEffect(() => {
    housekeeping()
    let day = today()
    const timer = window.setInterval(() => {
      tick()
      if (today() !== day) {
        day = today()
        housekeeping()
      }
    }, 1000)
    const stopDrift = watchDrift()
    return () => {
      window.clearInterval(timer)
      stopDrift()
    }
  }, [])
}

function typing(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
}

/** The selected words in the focused box, for Fix my message. */
function selectedInField(): { text: string; target?: HTMLInputElement | HTMLTextAreaElement; range?: [number, number] } {
  const el = document.activeElement
  if ((el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type === 'text')) && !el.closest('.a-sheet')) {
    const from = el.selectionStart ?? 0
    const to = el.selectionEnd ?? 0
    if (to > from) return { text: el.value.slice(from, to), target: el, range: [from, to] }
    if (el.value.trim()) return { text: el.value, target: el, range: [0, el.value.length] }
  }
  return { text: window.getSelection()?.toString() ?? '' }
}

function moveSelection(step: number) {
  const rows = [...document.querySelectorAll<HTMLButtonElement>('.a-pane .a-task__title')]
  if (!rows.length) return
  const current = rows.findIndex((r) => r.dataset.task === getUi().selectedId)
  const next = rows[Math.max(0, Math.min(rows.length - 1, current === -1 ? 0 : current + step))]
  next.focus()
  setUi({ selectedId: next.dataset.task })
}

function useShortcuts() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const ctrl = event.ctrlKey || event.metaKey
      const ui = getUi()
      if (ctrl && event.shiftKey && (event.code === 'Space' || event.key === ' ')) {
        event.preventDefault()
        openPanel('talk', { talkSeed: `listen-${Date.now()}` })
        return
      }
      if (ctrl && event.shiftKey && event.code === 'Semicolon') {
        event.preventDefault()
        openPanel('write', { writeSeed: selectedInField() })
        return
      }
      if (ctrl && !event.shiftKey && (event.key === 'k' || event.key === 'K' || ((event.key === 'f' || event.key === 'F') && !typing(event.target)))) {
        event.preventDefault()
        openPanel(ui.panel === 'search' ? null : 'search')
        return
      }
      if (typing(event.target) || ui.panel) return
      if (ctrl && (event.key === 'z' || event.key === 'Z') && !event.shiftKey) {
        event.preventDefault()
        undo()
        return
      }
      if (ctrl || event.altKey) return
      const state = getState()
      const selected = state.tasks.find((t) => t.id === ui.selectedId)
      const nav = NAV.find((n) => n.key === event.key)
      if (nav) {
        go(nav.view)
        return
      }
      switch (event.key) {
        case ' ': {
          if ((event.target as HTMLElement)?.closest?.('button, a, [role="button"]')) return
          event.preventDefault()
          togglePause()
          break
        }
        case 's':
        case 'S': {
          const task = selected && !selected.done ? selected : nextUp(state)
          startFocus(task ? { taskId: task.id } : {})
          break
        }
        case 'd':
        case 'D':
          if (selected) toggleDone(selected)
          break
        case 'b':
        case 'B':
          startBreak(5)
          break
        case 'n':
        case 'N':
          event.preventDefault()
          go('today')
          window.setTimeout(() => document.getElementById('quick-add')?.focus(), 30)
          break
        case 'p':
        case 'P':
          openPanel('plan')
          break
        case '?':
          openPanel('help')
          break
        case 'ArrowDown':
          event.preventDefault()
          moveSelection(1)
          break
        case 'ArrowUp':
          event.preventDefault()
          moveSelection(-1)
          break
        case 'Escape':
          dismiss(ui.bubble?.kind === 'say' || ui.bubble?.kind === 'upnext' ? ui.bubble : null)
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

/** The running timer, in the rail: what it is timing, the time left, and its buttons. */
function TimerCard() {
  const state = useAppState()
  const now = useNow(1000)
  const focus = state.focus
  if (!focus) {
    const next = nextUp(state)
    return (
      <div className="a-timer a-timer--idle">
        <p className="a-timer__label">Nothing running</p>
        <button type="button" className="a-btn a-btn--small a-btn--primary" onClick={() => startFocus(next ? { taskId: next.id } : {})}>
          ▶ {next ? `Start ${next.title}` : `Start a ${state.settings.focusMinutes}-min timer`}
        </button>
        <div className="a-timer__breaks" role="group" aria-label="Take a break">
          {[5, 10, 15].map((m) => (
            <button key={m} type="button" className="a-chipbtn" onClick={() => startBreak(m)}>
              ☕ {m}
            </button>
          ))}
        </div>
      </div>
    )
  }
  const onBreak = focus.phase === 'break'
  const left = onBreak ? ((focus.breakEndsAt ?? now) - now) / 1000 : remainingSec(focus, now)
  const share = onBreak ? left / Math.max(1, focus.breakSec ?? 1) : left / Math.max(1, focus.plannedSec)
  return (
    <div className="a-timer" data-phase={focus.phase}>
      <p className="a-timer__label">
        {onBreak ? '☕ On a break' : `${focus.emoji} ${focus.title}`}
      </p>
      <p className="a-timer__time pixel" aria-live="off">
        {focus.phase === 'timeup' ? '0:00' : focus.phase === 'breakover' ? 'Back?' : clock(left)}
      </p>
      <span className="a-timer__bar" aria-hidden="true">
        <i style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }} />
      </span>
      <div className="a-timer__buttons">
        {(focus.phase === 'focus' || focus.phase === 'paused') && (
          <>
            <button type="button" className="a-chipbtn" onClick={togglePause}>
              {focus.phase === 'focus' ? 'Pause' : 'Resume'}
            </button>
            {focus.taskId && (
              <button type="button" className="a-chipbtn" onClick={() => finishFocus(true)}>
                Done
              </button>
            )}
            <button type="button" className="a-chipbtn" onClick={() => startBreak(5)}>
              Break
            </button>
            <button type="button" className="a-chipbtn" onClick={stopFocus} aria-label="Stop the timer">
              Stop
            </button>
          </>
        )}
        {onBreak && (
          <button type="button" className="a-chipbtn" onClick={endBreak}>
            I’m back
          </button>
        )}
      </div>
    </div>
  )
}

function Rail() {
  const state = useAppState()
  const ui = useUi()
  const day = today()
  const shown = visible(state.tasks)
  const counts: Partial<Record<View, number>> = {
    today: shown.filter((t) => t.day === day && !t.done && !t.parentId).length,
    inbox: shown.filter((t) => !t.day && !t.done).length,
  }
  return (
    <nav className="a-rail" aria-label="Akyu">
      <a className="a-brand" href="../" title="Akyu’s home page">
        <GhostSprite unit={1} tone={state.settings.tone} />
        <span className="pixel">akyu</span>
      </a>
      <ul className="a-nav">
        {NAV.map((item) => (
          <li key={item.view}>
            <button
              type="button"
              className="a-nav__item"
              aria-current={ui.view === item.view ? 'page' : undefined}
              onClick={() => go(item.view)}
              title={`${item.label} (${item.key})`}
            >
              <span className="a-nav__icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="a-nav__label">{item.label}</span>
              {!!counts[item.view] && <span className="a-nav__count pixel">{counts[item.view]}</span>}
            </button>
          </li>
        ))}
      </ul>
      <TimerCard />
      <div className="a-rail__tools">
        <button type="button" className="a-tool" onClick={() => openPanel('talk')} title="Talk to Akyu (Ctrl+Shift+Space)">
          💬 <span>Talk to Akyu</span>
        </button>
        <button type="button" className="a-tool" onClick={() => openPanel('write', { writeSeed: selectedInField() })} title="Fix my message (Ctrl+Shift+;)">
          ✍️ <span>Fix my message</span>
        </button>
        <button type="button" className="a-tool" onClick={() => openPanel('search')} title="Search (Ctrl+K)">
          🔎 <span>Search</span>
        </button>
        <button type="button" className="a-tool" onClick={() => openPanel('help')} title="Keyboard shortcuts (?)">
          ⌨️ <span>Shortcuts</span>
        </button>
      </div>
    </nav>
  )
}

function Main(): ReactNode {
  const ui = useUi()
  switch (ui.view) {
    case 'inbox':
      return <InboxView />
    case 'week':
      return <WeekView />
    case 'tags':
      return <TagsView />
    case 'recap':
      return <RecapView />
    case 'settings':
      return <SettingsView />
    default:
      return <TodayView />
  }
}

export function AkyuApp() {
  const state = useAppState()
  const ui = useUi()
  useTheme()
  useEngine()
  useShortcuts()

  return (
    <div className="a-app">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Rail />
      <main id="main" className="a-main" tabIndex={-1}>
        <Main />
      </main>

      {state.settings.onboarded && <Ghost />}
      {ui.panel === 'talk' && <TalkPanel />}
      {ui.panel === 'plan' && <PlanSheet />}
      {ui.panel === 'write' && <WritePanel key={ui.writeSeed?.text ?? ''} />}
      {ui.panel === 'edit' && <TaskEditor key={ui.editId} />}
      {ui.panel === 'search' && <SearchPalette />}
      {ui.panel === 'help' && <HelpSheet />}
      {!state.settings.onboarded && <Welcome />}
      <ToastBar />
    </div>
  )
}
