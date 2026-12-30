import type { ReactNode } from 'react'
import { PixelArt } from '../components/PixelArt'
import { GhostSprite } from '../ghost/GhostSprite'
import { INK } from '../ghost/sprite'
import { audienceHref } from '../lib/audience'
import { site } from '../site.config'
import './Future.css'

/**
 * What's next: the features that are not in the app yet. The landing page shows
 * only what Akyu does today; anything planned lives here, labelled as planned.
 *
 *   - Mac: the port is planned (site.macShipDate).
 *   - Looking at the window in front (email replies, explaining errors) was on the
 *     launch page before; today the app works from selected text instead.
 *   - Focus sounds: the ambience loops are recorded but not in the app yet.
 */

const SPEAKER_ROWS = [
  '....##...',
  '...###...',
  '######...',
  '######...',
  '######...',
  '######...',
  '...###...',
  '....##...',
]

function MacArt() {
  return (
    <div className="fart fart--mac" aria-hidden="true">
      <span className="fart__screen">
        <span className="fart__menubar">
          <i />
          <i />
          <i />
        </span>
        <GhostSprite className="fart__ghost" anim="idle" />
      </span>
      <span className="fart__base" />
    </div>
  )
}

function LookArt() {
  return (
    <div className="fart fart--look" aria-hidden="true">
      <span className="fart__win">
        <span className="fart__bar">Inbox</span>
        <span className="fart__mail">
          <b className="pixel">We have a meeting today at 4.</b>
          <i />
          <i />
        </span>
        <span className="fart__scan" />
      </span>
      <span className="fart__tag pixel">Akyu is looking</span>
    </div>
  )
}

function SoundArt() {
  return (
    <div className="fart fart--sound" aria-hidden="true">
      <PixelArt className="fart__speaker" rows={SPEAKER_ROWS} colors={{ '#': INK }} />
      <span className="fart__waves">
        <i />
        <i />
        <i />
      </span>
      <span className="fart__rain">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </div>
  )
}

interface Item {
  status: string
  title: string
  body: string
  points: readonly string[]
  art: ReactNode
}

const ITEMS: readonly Item[] = [
  {
    status: `Planned · ${site.macShipDate}`,
    title: 'Akyu for Mac',
    body: 'The same ghost, planner, voice and nudges, on macOS. Sign in with the same Google account you use on Windows.',
    points: ['The ghost on top of your Mac’s windows', 'Your tasks and calendar, synced with your PC'],
    art: <MacArt />,
  },
  {
    status: 'Planned',
    title: 'Help with what’s on your screen',
    body: 'Today Akyu helps with text you select. Next, it will be able to look at the window in front when you ask, so there’s nothing to select first.',
    points: [
      'Draft a reply to the email you’re reading',
      'Explain an error or a settings dialog in plain words',
      'Only when you ask, and it says so on screen while it looks',
    ],
    art: <LookArt />,
  },
  {
    status: 'In the works',
    title: 'Focus sounds',
    body: 'Soft, looping sounds to settle into a task, made to sit quietly under your work.',
    points: ['Rain on a window, a quiet café, brown noise', 'A forest morning, a fireplace, a library'],
    art: <SoundArt />,
  },
]

export function FuturePage() {
  return (
    <article className="future">
      <header className="future__head">
        <span className="future__ghost" aria-hidden="true">
          <GhostSprite anim="thinking" />
        </span>
        <div>
          <p className="doc__kicker pixel">What’s next</p>
          <h1>Coming to Akyu.</h1>
          <p className="future__lede">
            Everything on the <a href={audienceHref('../features/')}>Features page</a> is in the app today. These are next.
            When each one lands, it arrives as an update to the app you already have.
          </p>
        </div>
      </header>

      <ul className="future__list">
        {ITEMS.map((item) => (
          <li key={item.title} className="future__item card">
            <div className="future__art">{item.art}</div>
            <div className="future__words">
              <p className="captag pixel" data-when="later">
                {item.status}
              </p>
              <h2>{item.title}</h2>
              <p>{item.body}</p>
              <ul className="ticks">
                {item.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>

      <section className="future__ask card card--lilac">
        <div>
          <h2>What should Akyu do next?</h2>
          <p>
            Akyu is made by one person, {site.founder.name}, and ideas from the people who use it decide what comes
            after this list.
          </p>
        </div>
        <a className="btn" href={audienceHref('../contact/')}>
          <span className="btn__face">Suggest an idea</span>
        </a>
      </section>

      <p className="future__back">
        Want what’s already here? <a href={audienceHref('../#plans')}>See Akyu Pro plans</a>.
      </p>
    </article>
  )
}
