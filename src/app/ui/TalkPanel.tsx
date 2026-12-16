/**
 * Talk to it: press the ghost or Ctrl+Shift+Space, then talk or type. Akyu
 * answers (out loud, if you talked), and shows any change as a card you can
 * check first: nothing changes until you press Apply, and one Undo takes the
 * whole change back.
 */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { GhostSprite } from '../../ghost/GhostSprite'
import { applyChange, understand, type Change, type Reply } from '../model/brain'
import { hideForAnHour, startBreak, startFocus } from '../model/focus'
import { getState, useAppState } from '../model/store'
import { closePanel, go, openPanel, react, setUi, useUi } from '../model/ui'
import { canListen, listen, speak, stopSpeaking } from '../model/voice'

interface Message {
  id: number
  from: 'you' | 'akyu'
  text: string
  change?: Change
  status?: 'pending' | 'applied' | 'cancelled'
}

// The conversation lasts as long as the page: closing the panel keeps it.
let thread: Message[] = []
let count = 0
const listeners = new Set<() => void>()
function setThread(next: Message[]) {
  thread = next.slice(-40)
  for (const l of listeners) l()
}
function useThread(): Message[] {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => thread,
  )
}

export const TRY_SAYING = [
  'I lost an hour. Fix the rest of today.',
  'Break the essay into small steps.',
  'Add call mum on Sunday at 6.',
  'What’s left for this week?',
  'Summarise my day.',
]

/** Carries out a reply's action (start a timer, take a break, open a panel). */
function act(reply: Reply) {
  const action = reply.action
  if (!action) return
  if (action.type === 'focus') startFocus({ taskId: action.taskId, title: action.title, minutes: action.minutes })
  else if (action.type === 'break') startBreak(action.minutes)
  else if (action.type === 'plan') openPanel('plan', { planSeed: action.text })
  else if (action.type === 'write') openPanel('write')
  else if (action.type === 'view') go(action.view)
  else if (action.type === 'hide') hideForAnHour()
}

export function TalkPanel() {
  const ui = useUi()
  const state = useAppState()
  const messages = useThread()
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const stopListening = useRef<(() => void) | null>(null)
  const conversation = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [messages.length, ui.thinking])

  useEffect(() => {
    if (ui.talkSeed?.startsWith('listen') && canListen()) startListening()
    else input.current?.focus()
    // Run once per opening.
  }, [ui.talkSeed])

  useEffect(
    () => () => {
      stopListening.current?.()
      stopSpeaking()
      setUi({ listening: false, speaking: false, thinking: false, voice: 0 })
    },
    [],
  )

  function send(said: string, byVoice = false) {
    const words = said.trim()
    if (!words) return
    setText('')
    setError('')
    const mine: Message = { id: ++count, from: 'you', text: words }
    setThread([...thread, mine])
    setUi({ thinking: true })
    // A short think: answers that arrive instantly feel like a form, not a friend.
    window.setTimeout(() => {
      const reply = understand(words, getState())
      setUi({ thinking: false })
      const answer: Message = {
        id: ++count,
        from: 'akyu',
        text: reply.say,
        change: reply.change,
        status: reply.change ? 'pending' : undefined,
      }
      setThread([...thread, answer])
      if (reply.happy) react('celebrateSmall')
      act(reply)
      if (byVoice && getState().settings.voiceReplies) {
        speak(reply.say, {
          onStart: () => setUi({ speaking: true }),
          onLevel: (voice) => setUi({ voice }),
          onEnd: () => {
            setUi({ speaking: false, voice: 0 })
            // Keep listening if you want to keep going; a pending change waits for a click.
            if (conversation.current && !reply.change && !reply.action) startListening()
            else conversation.current = false
          },
        })
      } else {
        conversation.current = false
      }
    }, 450 + Math.min(600, words.length * 8))
  }

  function startListening() {
    if (ui.listening) return
    stopSpeaking()
    setError('')
    conversation.current = true
    setUi({ listening: true })
    stopListening.current = listen(
      {
        onPartial: (partial) => setText(partial),
        onFinal: (final) => send(final, true),
        onEnd: () => {
          setUi({ listening: false, voice: 0 })
          stopListening.current = null
        },
        onError: (message) => {
          setError(message)
          conversation.current = false
        },
        onLevel: (voice) => setUi({ voice }),
      },
      { privateMode: getState().settings.privateVoice },
    )
  }

  function stop() {
    conversation.current = false
    stopListening.current?.()
  }

  function decide(message: Message, apply: boolean) {
    if (apply && message.change) {
      applyChange(message.change)
      if (message.change.ops.some((op) => op.type === 'update' && op.patch.done)) react('celebrateBig')
    }
    setThread(thread.map((m) => (m.id === message.id ? { ...m, status: apply ? 'applied' : 'cancelled' } : m)))
  }

  return (
    <section className="a-talk" data-side={state.settings.ghostSide} aria-label="Talk to Akyu">
      <header className="a-talk__bar">
        <span className="pixel">akyu</span>
        <span className="a-talk__dot" data-on={ui.listening ? '' : undefined} aria-hidden="true" />
        <span className="a-talk__status">{ui.listening ? 'Listening…' : ui.thinking ? 'Thinking…' : ui.speaking ? 'Talking…' : ''}</span>
        <button type="button" className="a-sheet__close" aria-label="Close" onClick={closePanel}>
          ✕
        </button>
      </header>

      <div className="a-talk__thread" aria-live="polite">
        {!messages.length && (
          <div className="a-talk__hello">
            <p className="pixel">Hi{state.settings.name ? `, ${state.settings.name}` : ''}. Say it the way you’d say it to a friend.</p>
            <p className="a-soft">Or try:</p>
            <ul className="a-talk__try">
              {TRY_SAYING.map((line) => (
                <li key={line}>
                  <button type="button" className="a-chipbtn" onClick={() => send(line)}>
                    “{line}”
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {messages.map((m) =>
          m.from === 'you' ? (
            <p key={m.id} className="a-talk__you">
              {m.text}
            </p>
          ) : (
            <div key={m.id} className="a-talk__akyu">
              <GhostSprite className="a-talk__avatar" unit={1} tone={state.settings.tone} mood="happy" />
              <div className="a-talk__answer">
                <p>{m.text}</p>
                {m.change && (
                  <div className="a-talk__change" data-status={m.status}>
                    <ul>
                      {m.change.lines.map((line, i) => (
                        <li key={i} className="pixel">
                          <span aria-hidden="true">{line.emoji}</span> {line.title}
                          {line.from && <span className="a-soft"> · {line.from}</span>}
                          {line.to && (
                            <>
                              {' '}
                              <span className="a-change__arrow">→</span> {line.to}
                            </>
                          )}
                        </li>
                      ))}
                    </ul>
                    {m.status === 'pending' ? (
                      <div className="a-talk__buttons">
                        <button type="button" className="a-btn a-btn--small a-btn--primary" onClick={() => decide(m, true)}>
                          Apply
                        </button>
                        <button type="button" className="a-btn a-btn--small" onClick={() => decide(m, false)}>
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p className="a-talk__done">{m.status === 'applied' ? 'Applied. Undo is at the bottom of the screen.' : 'Cancelled.'}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ),
        )}
        {ui.thinking && (
          <p className="a-talk__thinking" aria-label="Akyu is thinking">
            <i />
            <i />
            <i />
          </p>
        )}
        <div ref={end} />
      </div>

      {error && <p className="a-talk__error">{error}</p>}

      <form
        className="a-talk__input"
        onSubmit={(event) => {
          event.preventDefault()
          send(text)
        }}
      >
        <input
          ref={input}
          className="a-input"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={ui.listening ? 'Listening…' : 'Talk or type…'}
          aria-label="Say something to Akyu"
          autoComplete="off"
        />
        {canListen() && (
          <button
            type="button"
            className="a-mic"
            data-on={ui.listening ? '' : undefined}
            aria-label={ui.listening ? 'Stop listening' : 'Talk (Ctrl+Shift+Space)'}
            title={ui.listening ? 'Stop listening' : 'Talk (Ctrl+Shift+Space)'}
            onClick={() => (ui.listening ? stop() : startListening())}
          >
            <span className="a-mic__wave" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          </button>
        )}
        <button type="submit" className="a-btn a-btn--primary a-btn--small" disabled={!text.trim()}>
          Send
        </button>
      </form>
    </section>
  )
}
