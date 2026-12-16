/**
 * Fix my message (Ctrl+Shift+;): select words in any box in Akyu, or paste a
 * message, and pick a style. Insert puts it back in the same box; anywhere
 * else, Copy puts it on the clipboard. It never sends anything.
 */

import { useMemo, useState } from 'react'
import { GhostSprite } from '../../ghost/GhostSprite'
import { showToast, useAppState } from '../model/store'
import { closePanel, useUi, type WriteSeed } from '../model/ui'
import { rewrite, STYLES, type WriteStyle } from '../model/writing'
import { Sheet } from './parts'

/** Puts text into a field React controls, so its own state hears about it. */
function insertInto(seed: WriteSeed, text: string): boolean {
  const field = seed.target
  if (!field || !field.isConnected) return false
  const [from, to] = seed.range ?? [0, field.value.length]
  const next = field.value.slice(0, from) + text + field.value.slice(to)
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(field, next)
  field.dispatchEvent(new Event('input', { bubbles: true }))
  field.focus()
  field.setSelectionRange(from, from + text.length)
  return true
}

export function WritePanel() {
  const ui = useUi()
  const tone = useAppState().settings.tone
  const seed = ui.writeSeed
  const [source, setSource] = useState(seed?.text ?? '')
  const [style, setStyle] = useState<WriteStyle>('polish')
  const [own, setOwn] = useState('')
  const result = useMemo(() => rewrite(source, style, own), [source, style, own])
  const unchanged = !!source.trim() && result.trim() === source.trim()
  const canInsert = !!seed?.target?.isConnected

  return (
    <Sheet title="Fix my message" wide>
      <label className="a-write__label" htmlFor="write-source">
        Your words
      </label>
      <textarea
        id="write-source"
        className="a-input a-write__source"
        rows={4}
        value={source}
        autoFocus={!seed?.text}
        placeholder="Paste or type a message. “hey sry cant make it tmrw, can we do thurs?? my bad”"
        onChange={(event) => setSource(event.target.value)}
      />

      <div className="a-write__styles" role="radiogroup" aria-label="Style">
        {STYLES.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={style === s.id} className="a-chipbtn" onClick={() => setStyle(s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      {style === 'own' && (
        <input
          className="a-input"
          value={own}
          autoFocus
          onChange={(event) => setOwn(event.target.value)}
          placeholder="Describe it: “short and warm”, “professional, for my manager”"
          aria-label="Your own style"
        />
      )}

      {source.trim() && (
        <div className="a-write__card">
          <GhostSprite unit={2} tone={tone} mood="happy" anim="talkLoop" />
          <p className="a-write__result pixel" aria-live="polite">
            {unchanged ? 'Looks good already. Nothing to change.' : result}
          </p>
        </div>
      )}

      <p className="a-soft a-write__fine">
        Rewritten on this device with careful rules, not an AI. It pastes only into the box your words came from; sending is always up to you.
      </p>

      <div className="a-sheet__actions">
        {canInsert && (
          <button
            type="button"
            className="a-btn a-btn--primary"
            disabled={!source.trim() || unchanged}
            onClick={() => {
              if (insertInto(seed!, result)) {
                showToast('Put back where you were typing.')
                closePanel()
              }
            }}
          >
            Insert
          </button>
        )}
        <button
          type="button"
          className={`a-btn ${canInsert ? '' : 'a-btn--primary'}`}
          disabled={!source.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(unchanged ? source : result)
              showToast('Copied. Paste it where you were typing.')
              closePanel()
            } catch {
              showToast('Couldn’t reach the clipboard. Select the words and copy them yourself.')
            }
          }}
        >
          Copy
        </button>
        <button type="button" className="a-btn" onClick={closePanel}>
          Close
        </button>
      </div>
    </Sheet>
  )
}
