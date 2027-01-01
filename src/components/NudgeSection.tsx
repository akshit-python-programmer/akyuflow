import { useVisit } from '../lib/visit'
import { copy } from '../lib/copy'
import { Demo } from './Demo'
import { DemoTag } from './DemoTag'
import { BREAK_LABEL, CHOICES } from './NudgePanel'
import './NudgeSection.css'

/** What each answer means, in the app's own terms. */
const MEANING: Record<'back' | 'part', string> = {
  back: 'You wandered off. Pick the task back up.',
  part: 'Akyu guessed wrong. It learns, and leaves that page alone for this task.',
}

export function NudgeSection() {
  const visit = useVisit()
  const c = copy()

  return (
    <section className="section nudgesec" id="nudge" data-recap="The nudge">
      <div className="wrap nudgesec__grid">
        <div className="nudgesec__copy" data-reveal>
          <p className="kicker pixel">
            <b>05</b>
            <span>Notices drift</span>
          </p>
          <h2 className="nudgesec__title">{c.nudge.title}</h2>
          <p className="nudgesec__lede">{c.nudge.lede}</p>
          <dl className="nudgesec__meanings">
            {CHOICES.map((choice) => (
              <div key={choice.id}>
                <dt>{choice.label}:</dt> <dd>{MEANING[choice.id as 'back' | 'part']}</dd>
              </div>
            ))}
            <div>
              <dt>{BREAK_LABEL}, Why?, Not now:</dt> <dd>quiet links, for a pause on purpose, a reason, or a pass.</dd>
            </div>
          </dl>
          <ul className="ticks nudgesec__smart">
            <li>
              <strong>Knows research from rabbit holes.</strong> A lecture video for your essay is fine. Three detours
              deep, it asks.
            </li>
            <li>
              <strong>Park it:</strong> save the page to your Inbox for later and get back to work.
            </li>
            <li>
              <strong>Judged on your computer first.</strong> Only an unclear window is checked with the AI, and only while a
              focus session runs.
            </li>
          </ul>
          {!visit.ghostHidden && (
            <p className="nudgesec__try small soft">
              Want to feel it? Open another tab for ten seconds, then come back.
            </p>
          )}
        </div>

        <div className="nudgesec__stage" data-reveal>
          <Demo part="drift" />
          <div className="nudgesec__foot">
            <DemoTag capability="nudge" />
          </div>
        </div>
      </div>
    </section>
  )
}
