import { useState } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import { demoStarted, useDemoRequest } from '../lib/akyu'
import { ASK_KEYS, FIX_KEYS } from '../lib/device'
import { useInView, useStory } from '../lib/inview'
import './WritingSection.css'

/**
 * "Writes with you": Fix my message and asking about a selection, both drawn.
 *
 * Fix my message (Ctrl+Shift+;): select your words in any app, Akyu rewrites
 * them, and Insert pastes back into the same box. Ask about a selection
 * (Ctrl+Shift+F10, or Control+Shift+E on a Mac): highlight anything, then ask. Neither reads the screen:
 * only the selected text is used, when you press the shortcut.
 */

const STYLES = ['Polish', 'Fix grammar', 'Shorter', 'More formal', 'Friendlier', 'Your own…'] as const

const DRAFT = 'hey sry cant make it tmrw, can we do thurs?? my bad'
const POLISHED = 'Hi! Sorry, I can’t make it tomorrow. Could we do Thursday instead?'
const SHORTER = 'Sorry, can’t do tomorrow. Thursday instead?'

/** Beats in ms: typing, selecting, the keys, the card, Shorter, the press, inserted. */
const FIX_BEATS = [1800, 800, 800, 1900, 1700, 450, 2300] as const
const SELECT = 1
const KEYS = 2
const CARD = 3
const SHORT = 4
const PRESS = 5
const INSERTED = 6

/** Beats in ms: selecting the error, the keys, the question, the answer. */
const ASK_BEATS = [1100, 800, 1100, 3200] as const

function Keys({ keys, shown }: { keys: readonly string[]; shown: boolean }) {
  return (
    <span className="write__keys" data-shown={shown ? '' : undefined} aria-hidden="true">
      {keys.map((key) => (
        <kbd key={key} className="pixel">
          {key}
        </kbd>
      ))}
    </span>
  )
}

function FixMessage({ beat, round }: { beat: number; round: number }) {
  const text = beat >= INSERTED ? SHORTER : DRAFT
  const card = beat >= CARD && beat < INSERTED

  return (
    <div className="write__chat card">
      <div className="write__bar">
        <span className="write__icon" />
        Team chat
      </div>
      <div className="write__thread">
        <p className="write__msg">
          <b>Lee</b> Morning! Are we still on for 11 tomorrow?
        </p>
      </div>

      <div className="write__compose">
        <p className="write__box" data-done={beat >= INSERTED ? '' : undefined}>
          <span
            key={`${round}-${beat >= INSERTED}`}
            className="write__text"
            data-typing={beat === 0 ? '' : undefined}
            data-selected={beat >= SELECT && beat < INSERTED ? '' : undefined}
          >
            {text}
          </span>
          <span className="write__caret" />
        </p>
        <Keys keys={FIX_KEYS} shown={beat === KEYS} />
      </div>

      <div className="write__card" data-shown={card ? '' : undefined}>
        <div className="write__say">
          <GhostSprite className="write__ghost" mood="happy" anim={card ? 'talkLoop' : undefined} />
          <p className="write__rewrite pixel" key={beat >= SHORT ? 'short' : 'polish'}>
            {beat >= SHORT ? SHORTER : POLISHED}
          </p>
        </div>
        <div className="write__actions">
          <span className="write__insert" data-pressed={beat === PRESS ? '' : undefined}>
            Insert
          </span>
          <span className="write__close">Close</span>
        </div>
        <p className="write__styles">
          {STYLES.map((style) => (
            <span key={style} data-on={(beat >= SHORT ? 'Shorter' : 'Polish') === style ? '' : undefined}>
              {style}
            </span>
          ))}
        </p>
      </div>

      <p className="write__note small" data-shown={beat >= INSERTED ? '' : undefined}>
        Pasted back where you were typing. Sending is up to you.
      </p>
    </div>
  )
}

function AskSelection({ beat }: { beat: number }) {
  return (
    <div className="write__ask card card--lilac">
      <div className="write__dialog">
        <p className="write__dlgtitle">Setup</p>
        <p className="write__error">
          <span className="write__sel" data-on={beat >= 0 ? '' : undefined} data-sweep={beat === 0 ? '' : undefined}>
            Error 0x80070005: Access is denied.
          </span>
        </p>
        <Keys keys={ASK_KEYS} shown={beat === 1} />
      </div>
      <div className="write__askthread">
        <p className="write__q" data-shown={beat >= 2 ? '' : undefined}>
          What does this mean?
        </p>
        <div className="write__a" data-shown={beat >= 3 ? '' : undefined}>
          <GhostSprite className="write__ghost" mood="happy" />
          <p>
            Windows blocked it: the installer needs permission. Right-click it and choose <b>Run as administrator</b>.
          </p>
        </div>
      </div>
    </div>
  )
}

export function WritingSection() {
  const [frame, live] = useInView<HTMLDivElement>(0.3)
  const [restart, setRestart] = useState(0)
  const fix = useStory(FIX_BEATS, live, CARD, restart)
  const ask = useStory(ASK_BEATS, live, 3)

  useDemoRequest(['fix'], () => {
    demoStarted('fix', 'ghost')
    setRestart((n) => n + 1)
  })

  return (
    <section className="section write" id="write" data-recap="Writes with you">
      <div className="wrap split">
        <div className="split__copy" data-reveal>
          <p className="kicker pixel">
            <b>06</b>
            <span>Writes with you</span>
          </p>
          <h2>Stuck on a message? Fix it right where you’re typing.</h2>
          <p className="lede">
            Select your words in any app and press <kbd className="key">{FIX_KEYS.join('+')}</kbd>. Akyu tidies them in a
            second, and Insert puts them back where they were.
          </p>
          <ul className="ticks">
            <li>
              <strong>Pick the tone:</strong> Polish, Fix grammar, Shorter, More formal, Friendlier, or describe your
              own.
            </li>
            <li>
              <strong>Ask about anything you select.</strong> Highlight an email, an error or a paragraph, press{' '}
              <kbd className="key">{ASK_KEYS.join('+')}</kbd>, and ask what to reply or what it means.
            </li>
            <li>
              <strong>It never sends anything.</strong> It pastes only into the box your words came from. If it can’t
              be sure, it copies instead.
            </li>
          </ul>
        </div>

        <div className="write__stage" id="write-demo" tabIndex={-1} ref={frame} data-reveal>
          <figure
            role="img"
            aria-label={`Animated illustration. In a team chat, someone types “${DRAFT}”, selects it and presses ${FIX_KEYS.join('+')}. Akyu suggests “${POLISHED}”, then the Shorter style gives “${SHORTER}”, and Insert pastes it back into the message box.`}
          >
            <FixMessage beat={fix.beat} round={fix.round} />
          </figure>
          <figure
            role="img"
            aria-label={`Animated illustration. An error message “Error 0x80070005: Access is denied.” is selected, ${ASK_KEYS.join('+')} is pressed and the question “What does this mean?” is asked. Akyu answers that Windows blocked it because the installer needs permission, and to right-click it and choose Run as administrator.`}
          >
            <AskSelection beat={ask.beat} />
          </figure>
        </div>
      </div>
    </section>
  )
}
