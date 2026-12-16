/**
 * What the ghost says, in its pixel voice, with the app's own answers:
 * Done / 10 more minutes / Move on; Start / Snooze 5 min / Skip; Back to task /
 * This is part of the task. Answers are the same size: neither is the wrong one.
 */

import { useState } from 'react'
import { durationLabel, spellSeconds, timeLabel } from '../model/dates'
import {
  addMinutes,
  answerNudge,
  answerReminder,
  endBreak,
  finishFocus,
  remainingSec,
  startBreak,
  startFocus,
} from '../model/focus'
import { commit, getState, nextOrder, newId, useAppState } from '../model/store'
import { dismiss, useUi } from '../model/ui'

export function Bubble({ compact = false }: { compact?: boolean }) {
  const state = useAppState()
  const ui = useUi()
  const focus = state.focus
  const [why, setWhy] = useState(false)
  const [parking, setParking] = useState(false)
  const [link, setLink] = useState('')

  if (focus?.phase === 'timeup') {
    return (
      <div className="a-bubble" role="alertdialog" aria-label="Time’s up">
        <p className="a-bubble__line pixel">Time’s up. How did it go?</p>
        <p className="a-bubble__sub">{focus.emoji} {focus.title}</p>
        <div className="a-bubble__answers">
          <button type="button" className="a-answer" onClick={() => finishFocus(true)} autoFocus={!compact}>
            Done
          </button>
          <button type="button" className="a-answer" onClick={() => addMinutes(10)}>
            10 more minutes
          </button>
          <button type="button" className="a-answer" onClick={() => finishFocus(false)}>
            Move on
          </button>
        </div>
      </div>
    )
  }

  if (focus?.phase === 'breakover') {
    const left = Math.max(0, remainingSec(focus))
    return (
      <div className="a-bubble" role="alertdialog" aria-label="Break’s over">
        <p className="a-bubble__line pixel">Break’s over. Back to {focus.title}?</p>
        <p className="a-bubble__sub">You had {durationLabel(Math.ceil(left / 60))} left.</p>
        <div className="a-bubble__answers">
          <button type="button" className="a-answer" onClick={endBreak} autoFocus={!compact}>
            Start
          </button>
          <button type="button" className="a-answer" onClick={() => startBreak(5)}>
            5 more minutes
          </button>
        </div>
      </div>
    )
  }

  const bubble = ui.bubble
  if (!bubble) return null

  if (bubble.kind === 'say') {
    return (
      <div className="a-bubble a-bubble--say" role="status">
        <p className="a-bubble__line pixel">{bubble.text}</p>
      </div>
    )
  }

  if (bubble.kind === 'reminder') {
    const now = new Date().getHours() * 60 + new Date().getMinutes()
    const lead = bubble.start - now
    return (
      <div className="a-bubble" role="alertdialog" aria-label="Reminder">
        <p className="a-bubble__line pixel">
          {bubble.emoji} {bubble.title} {lead > 0 ? `in ${lead} min` : 'is starting now'}
        </p>
        <p className="a-bubble__sub">At {timeLabel(bubble.start)}</p>
        <div className="a-bubble__answers">
          <button type="button" className="a-answer" onClick={() => answerReminder(bubble.taskId, 'start')}>
            Start
          </button>
          <button type="button" className="a-answer" onClick={() => answerReminder(bubble.taskId, 'snooze')}>
            Snooze 5 min
          </button>
          <button type="button" className="a-answer" onClick={() => answerReminder(bubble.taskId, 'skip')}>
            Skip
          </button>
        </div>
      </div>
    )
  }

  if (bubble.kind === 'upnext') {
    return (
      <div className="a-bubble" role="dialog" aria-label="Up next">
        <p className="a-bubble__line pixel">
          Up next: {bubble.emoji} {bubble.title}
        </p>
        <div className="a-bubble__answers">
          <button type="button" className="a-answer" onClick={() => startFocus({ taskId: bubble.taskId })}>
            Start
          </button>
          <button type="button" className="a-answer" onClick={() => dismiss(bubble)}>
            Later
          </button>
        </div>
      </div>
    )
  }

  // The nudge.
  const park = () => {
    const text = link.trim()
    if (!text) return
    const isUrl = /^https?:\/\//i.test(text)
    const title = isUrl ? new URL(text).hostname.replace(/^www\./, '') : text
    commit('Parked it in your Inbox', (s) => ({
      ...s,
      tasks: [
        ...s.tasks,
        {
          id: newId(),
          title: isUrl ? `Look at ${title}` : text,
          emoji: '🔖',
          minutes: 15,
          link: isUrl ? text : undefined,
          done: false,
          createdAt: Date.now(),
          order: nextOrder(getState().tasks),
        },
      ],
    }))
    setLink('')
    setParking(false)
    answerNudge('back')
  }

  return (
    <div className="a-bubble a-bubble--nudge" role="alertdialog" aria-label="Akyu noticed you were away">
      <p className="a-bubble__line pixel">
        You were away for {spellSeconds(bubble.awaySec)}. No guilt. What now?
      </p>
      <div className="a-bubble__answers a-bubble__answers--two">
        <button type="button" className="a-answer" onClick={() => answerNudge('back')} autoFocus={!compact}>
          Back to task
        </button>
        <button type="button" className="a-answer" onClick={() => answerNudge('part')}>
          This is part of the task
        </button>
      </div>
      <p className="a-bubble__links">
        <button type="button" onClick={() => answerNudge('break')}>
          5-min break
        </button>
        <button type="button" aria-expanded={parking} onClick={() => setParking((p) => !p)}>
          Park it
        </button>
        <button type="button" aria-expanded={why} onClick={() => setWhy((w) => !w)}>
          Why?
        </button>
        <button type="button" onClick={() => answerNudge('notnow')}>
          Not now
        </button>
      </p>
      {why && (
        <p className="a-bubble__why">
          You started “{bubble.taskTitle}” and left Akyu’s tab for a while. A browser can’t see which page you went to,
          so I just ask. Answer “part of the task” and I won’t ask again for this one.
        </p>
      )}
      {parking && (
        <form
          className="a-bubble__park"
          onSubmit={(event) => {
            event.preventDefault()
            park()
          }}
        >
          <input
            className="a-input"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="Paste the page’s link, or a note"
            aria-label="What to park in your Inbox"
            autoFocus
          />
          <button type="submit" className="a-answer">
            Park
          </button>
        </form>
      )}
    </div>
  )
}
