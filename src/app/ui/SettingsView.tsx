/** Settings: appearance, focus and nudges, voice, what Akyu remembers, and your data. */

import { useRef, useState, type ReactNode } from 'react'
import { GhostSprite } from '../../ghost/GhostSprite'
import { fromInputTime, toInputTime } from '../model/dates'
import { askNotificationPermission, notificationsSupported } from '../model/signals'
import { commit, eraseEverything, getState, importState, newId, setState, showToast, useAppState } from '../model/store'
import type { Settings } from '../model/types'
import { canListen } from '../model/voice'
import { canFloat, openFloating } from './pip'

export const ACCENTS = ['#5fe3c0', '#7cc4ff', '#b9b0ff', '#ff9ec0', '#ffb58c', '#ffd66e'] as const

function set(patch: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
}

function Row({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="a-set">
      <div className="a-set__text">
        <p className="a-set__label">{label}</p>
        {hint && <p className="a-set__hint">{hint}</p>}
      </div>
      <div className="a-set__control">{children}</div>
    </div>
  )
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className="a-switch" onClick={() => onChange(!on)}>
      <span />
    </button>
  )
}

function Choice<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: ReadonlyArray<readonly [T, string]>
  onChange: (value: T) => void
  label: string
}) {
  return (
    <div className="a-seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v} className="a-segbtn" onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  )
}

/** Shrinks a picture to at most 1920 px wide and stores it as a JPEG. */
async function pictureFrom(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, 1920 / img.naturalWidth, 1200 / img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.8)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function SettingsView() {
  const state = useAppState()
  const s = state.settings
  const picture = useRef<HTMLInputElement>(null)
  const backup = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState('')
  const [erasing, setErasing] = useState(false)
  const quietOn = s.quietFrom !== s.quietTo

  return (
    <section className="a-pane a-pane--single a-settings" aria-labelledby="settings-title">
      <header className="a-head">
        <div>
          <p className="a-head__kicker">Make it yours</p>
          <h1 id="settings-title">Settings</h1>
        </div>
      </header>

      <div className="a-panelbox">
        <h2 className="a-group__title">You</h2>
        <Row label="What should Akyu call you?">
          <input className="a-input" value={s.name} maxLength={24} placeholder="Your first name" onChange={(e) => set({ name: e.target.value })} aria-label="Your name" />
        </Row>
      </div>

      <div className="a-panelbox">
        <h2 className="a-group__title">Appearance</h2>
        <Row label="Theme">
          <Choice
            label="Theme"
            value={s.theme}
            options={[
              ['light', 'Light'],
              ['dark', 'Dark'],
              ['system', 'Match system'],
            ]}
            onChange={(theme) => set({ theme })}
          />
        </Row>
        <Row label="Accent colour">
          <div className="a-accents" role="radiogroup" aria-label="Accent colour">
            {ACCENTS.map((colour) => (
              <button
                key={colour}
                type="button"
                role="radio"
                aria-checked={s.accent === colour}
                aria-label={colour}
                className="a-accent"
                style={{ background: colour }}
                onClick={() => set({ accent: colour })}
              />
            ))}
            <label className="a-accent a-accent--own" title="Your own colour" data-on={!ACCENTS.includes(s.accent as (typeof ACCENTS)[number]) ? '' : undefined}>
              <span className="sr-only">Your own colour</span>
              <input type="color" value={s.accent} onChange={(e) => set({ accent: e.target.value })} />
            </label>
          </div>
        </Row>
        <Row label="Your own picture" hint="Shown behind frosted panels. It stays in this browser.">
          <div className="a-row">
            <button type="button" className="a-btn a-btn--small" onClick={() => picture.current?.click()}>
              {s.wallpaper ? 'Change picture' : 'Choose a picture'}
            </button>
            {s.wallpaper && (
              <button type="button" className="a-btn a-btn--small" onClick={() => set({ wallpaper: '' })}>
                Remove
              </button>
            )}
            <input
              ref={picture}
              type="file"
              accept="image/*"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                try {
                  set({ wallpaper: await pictureFrom(file) })
                } catch {
                  showToast('That picture couldn’t be opened. Try a JPEG or PNG.')
                }
              }}
            />
          </div>
        </Row>
        <Row label="Tint the ghost">
          <div className="a-row">
            {(['mint', 'peach', 'lilac'] as const).map((tone) => (
              <button key={tone} type="button" className="a-tonebtn" aria-pressed={s.tone === tone} onClick={() => set({ tone })}>
                <GhostSprite unit={1} tone={tone} />
                <span>{tone[0].toUpperCase() + tone.slice(1)}</span>
              </button>
            ))}
          </div>
        </Row>
      </div>

      <div className="a-panelbox">
        <h2 className="a-group__title">Focus, reminders and nudges</h2>
        <Row label="Timer for a task with no length">
          <Choice
            label="Default session length"
            value={s.focusMinutes}
            options={[
              [15, '15 min'],
              [25, '25 min'],
              [45, '45 min'],
              [60, '60 min'],
            ]}
            onChange={(focusMinutes) => set({ focusMinutes })}
          />
        </Row>
        <Row
          label="Ask when I drift"
          hint="During a focus session, if you leave Akyu’s tab for this long, it asks kindly when you come back (or while you’re away, if it’s floating)."
        >
          <Choice
            label="Ask after"
            value={s.nudgeAfterSec}
            options={[
              [0, 'Off'],
              [30, '30 s'],
              [60, '1 min'],
              [180, '3 min'],
              [300, '5 min'],
            ]}
            onChange={(nudgeAfterSec) => set({ nudgeAfterSec })}
          />
        </Row>
        <Row label="Remind me 5 minutes before" hint="Anything with a time on today’s calendar, with Start, Snooze and Skip.">
          <Toggle label="Reminders" on={s.reminders} onChange={(reminders) => set({ reminders })} />
        </Row>
        <Row label="Soft sounds">
          <Toggle label="Sounds" on={s.sounds} onChange={(sounds) => set({ sounds })} />
        </Row>
        {notificationsSupported() && (
          <Row label="System notifications" hint="When Akyu’s tab is in the background: time’s up, reminders, breaks and nudges.">
            <Toggle
              label="System notifications"
              on={s.notifications}
              onChange={async (on) => {
                if (!on) return set({ notifications: false })
                const ok = await askNotificationPermission()
                set({ notifications: ok })
                if (!ok) showToast('Notifications are blocked for this site. Allow them in the address bar first.')
              }}
            />
          </Row>
        )}
        <Row label="Quiet hours" hint="No reminders, nudges, sounds or notifications.">
          <div className="a-row">
            <Toggle
              label="Quiet hours"
              on={quietOn}
              onChange={(on) => set(on ? { quietFrom: 22 * 60, quietTo: 7 * 60 } : { quietFrom: 0, quietTo: 0 })}
            />
            {quietOn && (
              <>
                <input
                  type="time"
                  className="a-input a-input--time"
                  aria-label="Quiet from"
                  value={toInputTime(s.quietFrom)}
                  onChange={(e) => set({ quietFrom: fromInputTime(e.target.value) ?? s.quietFrom })}
                />
                <span>to</span>
                <input
                  type="time"
                  className="a-input a-input--time"
                  aria-label="Quiet until"
                  value={toInputTime(s.quietTo)}
                  onChange={(e) => set({ quietTo: fromInputTime(e.target.value) ?? s.quietTo })}
                />
              </>
            )}
          </div>
        </Row>
        <Row label="My day runs from" hint="Plans fit inside these hours.">
          <div className="a-row">
            <input
              type="time"
              className="a-input a-input--time"
              aria-label="Day starts"
              value={toInputTime(s.dayStart)}
              onChange={(e) => set({ dayStart: fromInputTime(e.target.value) ?? s.dayStart })}
            />
            <span>to</span>
            <input
              type="time"
              className="a-input a-input--time"
              aria-label="Day ends"
              value={toInputTime(s.dayEnd)}
              onChange={(e) => set({ dayEnd: fromInputTime(e.target.value) ?? s.dayEnd })}
            />
          </div>
        </Row>
        {canFloat() && (
          <Row label="Float Akyu above other windows" hint="A small always-on-top window with the ghost and its timer, like on the Windows desktop.">
            <button type="button" className="a-btn a-btn--small" onClick={() => void openFloating()}>
              Float it
            </button>
          </Row>
        )}
      </div>

      <div className="a-panelbox">
        <h2 className="a-group__title">Voice</h2>
        {!canListen() && <p className="a-soft">This browser can’t listen yet; typing works everywhere. Chrome and Edge can listen.</p>}
        <Row label="Answer out loud" hint="After you talk, Akyu answers in a warm voice and keeps listening if you want to go on.">
          <Toggle label="Answer out loud" on={s.voiceReplies} onChange={(voiceReplies) => set({ voiceReplies })} />
        </Row>
        <Row
          label="Privacy mode"
          hint="Asks the browser to understand your voice on this device. Where it can’t, it says so instead of sending audio."
        >
          <Toggle label="Privacy mode" on={s.privateVoice} onChange={(privateVoice) => set({ privateVoice })} />
        </Row>
      </div>

      <div className="a-panelbox">
        <h2 className="a-group__title">What Akyu remembers</h2>
        <p className="a-soft">Tell Akyu how you like things (“remember I work best in the mornings”). Every note is here to read or delete.</p>
        {state.notes.length > 0 && (
          <ul className="a-notes">
            {state.notes.map((n) => (
              <li key={n.id}>
                <span>{n.text}</span>
                <button
                  type="button"
                  className="a-link"
                  onClick={() => commit('Deleted a note', (st) => ({ ...st, notes: st.notes.filter((x) => x.id !== n.id) }))}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
        <form
          className="a-row"
          onSubmit={(e) => {
            e.preventDefault()
            if (!note.trim()) return
            commit('Noted', (st) => ({ ...st, notes: [...st.notes, { id: newId('n'), text: note.trim(), createdAt: Date.now() }] }))
            setNote('')
          }}
        >
          <input className="a-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" aria-label="Add a note" />
          <button type="submit" className="a-btn a-btn--small">
            Add
          </button>
        </form>
      </div>

      <div className="a-panelbox">
        <h2 className="a-group__title">Your data</h2>
        <p className="a-soft">
          Everything is kept in this browser on this device: tasks, calendar, focus sessions and notes. Nothing is sent anywhere. Export a copy to move it to
          another browser.
        </p>
        <div className="a-row">
          <button
            type="button"
            className="a-btn a-btn--small"
            onClick={() => {
              const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: 'application/json' })
              const a = document.createElement('a')
              a.href = URL.createObjectURL(blob)
              a.download = `akyu-${new Date().toISOString().slice(0, 10)}.json`
              a.click()
              URL.revokeObjectURL(a.href)
            }}
          >
            Export a copy
          </button>
          <button type="button" className="a-btn a-btn--small" onClick={() => backup.current?.click()}>
            Import a copy
          </button>
          <input
            ref={backup}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              try {
                importState(JSON.parse(await file.text()))
                showToast('Imported. Everything is as it was in that copy.')
              } catch {
                showToast('That file isn’t an Akyu copy.')
              }
            }}
          />
          {!erasing ? (
            <button type="button" className="a-btn a-btn--small a-btn--danger" onClick={() => setErasing(true)}>
              Erase everything
            </button>
          ) : (
            <span className="a-row">
              <span>Erase all tasks, sessions, notes and settings in this browser?</span>
              <button
                type="button"
                className="a-btn a-btn--small a-btn--danger"
                onClick={() => {
                  eraseEverything()
                  setErasing(false)
                }}
              >
                Yes, erase
              </button>
              <button type="button" className="a-btn a-btn--small" onClick={() => setErasing(false)}>
                Keep it
              </button>
            </span>
          )}
        </div>
      </div>

      <div className="a-panelbox a-about">
        <h2 className="a-group__title">About Akyu on the web</h2>
        <p>
          The same Akyu as on Windows: the ghost timer, plans and replans, Today, Inbox, Week and Tags, breaks, reminders, the nudge, Fix my message and
          your recap. A browser can’t see other apps, so a few things work differently:
        </p>
        <ul className="a-ticks">
          <li>The nudge notices when you leave Akyu’s tab, not which window you went to.</li>
          <li>Fix my message works on text you paste or select inside Akyu, and copies the result for anywhere else.</li>
          <li>The assistant runs on this device, so it understands the everyday requests rather than anything at all.</li>
          <li>Your plan stays in this browser and doesn’t sync with the Windows app yet.</li>
        </ul>
      </div>
    </section>
  )
}
