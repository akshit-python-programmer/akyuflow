import { useState, type CSSProperties } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import type { AnimationName } from '../ghost/anims'
import { demoStarted, useDemoRequest } from '../lib/akyu'
import { useInView, useStory } from '../lib/inview'
import './TalkSection.css'

/**
 * "Talk to it": a drawn conversation that plays on its own. You say a messy
 * sentence, Akyu thinks, answers, and shows the change; Apply moves the block on
 * the little calendar and offers one Undo. The words are the app's own pattern
 * (a change line "Gym · Today 6 pm → Tomorrow 6 pm", Apply, Undo).
 */

/** The beats, in ms: hello, listening, thinking, reply, the card, the press, done. */
const BEATS = [700, 2300, 1100, 1300, 1500, 450, 2900] as const
const LISTEN = 1
const THINK = 2
const REPLY = 3
const CARD = 4
const PRESS = 5
const DONE = 6

const SAID = 'push gym to tomorrow, I’m wiped'

const TRY_SAYING = [
  'I lost an hour. Fix the rest of today.',
  'Break the essay into small steps.',
  'Add call mum on Sunday at 6.',
  'What’s left for this week?',
  'Summarise my day.',
]

function ghostFor(beat: number): AnimationName {
  if (beat === LISTEN) return 'listening'
  if (beat === THINK) return 'thinking'
  if (beat === REPLY || beat === CARD) return 'talkLoop'
  if (beat === DONE) return 'celebrateSmall'
  return 'idle'
}

function Conversation({ beat, round }: { beat: number; round: number }) {
  const at = (step: number) => (beat >= step ? '' : undefined)
  const moved = beat >= DONE

  return (
    <div className="talk__window card card--lilac" data-beat={beat}>
      <div className="talk__bar">
        <span className="pixel">akyu</span>
        <span className="talk__dot" data-on={beat === LISTEN ? '' : undefined} />
      </div>

      <div className="talk__body">
        <div className="talk__thread">
          <p className="talk__you" data-shown={at(LISTEN)}>
            <span className="talk__wave" data-live={beat === LISTEN ? '' : undefined} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="talk__said" key={round} data-typing={beat === LISTEN ? '' : undefined}>
              {SAID}
            </span>
          </p>

          <div className="talk__akyu">
            <GhostSprite
              className="talk__avatar"
              anim={ghostFor(beat)}
              then="idle"
              playKey={beat === DONE ? round : 0}
              mood={beat >= REPLY ? 'happy' : 'idle'}
            />
            <div className="talk__answer">
              {beat === THINK && (
                <p className="talk__thinking pixel" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </p>
              )}
              <p className="talk__reply" data-shown={at(REPLY)}>
                Rest up. I’ll move it to tomorrow, same time.
              </p>
              <div className="talk__change" data-shown={at(CARD)}>
                <p className="pixel">
                  <span aria-hidden="true">🏋️</span> Gym · Today 6 pm <span className="talk__arrow">→</span> Tomorrow 6 pm
                </p>
                <div className="talk__buttons">
                  <span className="talk__apply" data-pressed={beat === PRESS ? '' : undefined} data-done={at(DONE)}>
                    {moved ? 'Applied' : 'Apply'}
                  </span>
                  <span className="talk__cancel">Cancel</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="talk__cal" aria-hidden="true">
          <div className="talk__days">
            <span>Today</span>
            <span>Tomorrow</span>
          </div>
          <div className="talk__grid">
            {['5 pm', '6 pm', '7 pm', '8 pm'].map((hour) => (
              <span key={hour} className="talk__hour pixel">
                {hour}
              </span>
            ))}
            <span className="talk__block talk__block--fixed pixel">Dinner</span>
            <span className="talk__block talk__block--gym pixel" data-moved={moved ? '' : undefined}>
              🏋️ Gym
            </span>
          </div>
        </div>
      </div>

      <p className="talk__toast" data-shown={at(DONE)}>
        <span>Moved Gym to tomorrow</span>
        <b>Undo</b>
      </p>
    </div>
  )
}

export function TalkSection() {
  const [frame, live] = useInView<HTMLDivElement>(0.3)
  const [restart, setRestart] = useState(0)
  const { beat, round } = useStory(BEATS, live, DONE, restart)

  useDemoRequest(['talk'], () => {
    demoStarted('talk', 'ghost')
    setRestart((n) => n + 1)
  })

  return (
    <section className="section talk" id="talk" data-recap="Talk to it">
      <div className="wrap split">
        <div className="split__copy" data-reveal>
          <p className="kicker pixel">
            <b>02</b>
            <span>Talk to it</span>
          </p>
          <h2>Say it the way you’d say it to a friend.</h2>
          <p className="lede">
            Press a shortcut or click the ghost, then talk or type. Akyu understands messy, human sentences, answers
            out loud, and turns what you said into changes you can check first.
          </p>
          <ul className="ticks">
            <li>
              <strong>Nothing changes until you press Apply.</strong> One Undo takes the whole change back.
            </li>
            <li>
              <strong>It talks back</strong> in a warm voice, then keeps listening if you want to keep going.
            </li>
            <li>
              <strong>It gets to know you.</strong> Tell it how you like things. It remembers, and you can read or
              delete every note it keeps.
            </li>
            <li>
              <strong>Prefer it private?</strong> Privacy mode understands your voice on your computer, not in the cloud.
            </li>
          </ul>
        </div>

        <div className="talk__stage" id="talk-demo" tabIndex={-1} ref={frame} data-reveal>
          <figure
            role="img"
            aria-label={`Animated illustration. Someone says “${SAID}”. Akyu answers “Rest up. I’ll move it to tomorrow, same time.” and shows the change Gym, today 6 pm to tomorrow 6 pm, with Apply and Cancel. Apply is pressed, the Gym block moves to tomorrow on the calendar, and a message offers Undo.`}
          >
            <Conversation beat={beat} round={round} />
          </figure>
          <div className="talk__try">
            <p className="pixel small">Or try saying:</p>
            <ul>
              {TRY_SAYING.map((line, i) => (
                <li key={line} style={{ '--i': i } as CSSProperties}>
                  “{line}”
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
