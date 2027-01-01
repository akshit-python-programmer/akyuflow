import type { CSSProperties, ReactNode } from 'react'
import { GhostSprite } from '../ghost/GhostSprite'
import { onMac } from '../lib/device'
import { useInView } from '../lib/inview'
import './Toolkit.css'

/**
 * "And the rest": the planner's everyday pieces as a grid of small drawn tiles.
 * Each one is a real part of the app today.
 */

function Views() {
  return (
    <div className="tk-views" aria-hidden="true">
      <span className="tk-views__rail">
        <i data-on="" />
        <i />
        <i />
        <i />
      </span>
      <span className="tk-views__list">
        <span className="tk-views__head pixel">Today · 3 of 6 done</span>
        {[
          ['📊', 'Finish the report', '#work', 'var(--mint-pale)'],
          ['📚', 'Revise chapter 4', '#study', '#e6e2ff'],
          ['🛒', 'Groceries', '#home', '#ffe4d6'],
        ].map(([emoji, title, tag, wash]) => (
          <span key={title} className="tk-views__row">
            <span className="tk-views__tick" />
            <span>{emoji}</span>
            <span className="tk-views__title">{title}</span>
            <span className="tk-views__tag" style={{ background: wash }}>
              {tag}
            </span>
          </span>
        ))}
      </span>
    </div>
  )
}

function Steps({ live }: { live: boolean }) {
  return (
    <div className="tk-steps" data-live={live ? '' : undefined} aria-hidden="true">
      <span className="tk-steps__big">✍️ Write the essay</span>
      {[
        ['Pick the question', '10 min'],
        ['Outline three points', '20 min'],
        ['Draft the intro', '25 min'],
        ['Write point one', '40 min'],
      ].map(([step, time], i) => (
        <span key={step} className="tk-steps__row" style={{ '--i': i } as CSSProperties}>
          <span>{step}</span>
          <b className="pixel">{time}</b>
        </span>
      ))}
    </div>
  )
}

function Spotted() {
  return (
    <div className="tk-spot" aria-hidden="true">
      <p className="tk-spot__bubble">
        <span className="pixel">You’ve spent 25 min on Budget.xlsx. Add it as a task?</span>
        <span className="tk-spot__btns">
          <b>Add it</b>
          <span>No thanks</span>
        </span>
      </p>
      <GhostSprite className="tk-spot__ghost" mood="right" anim="idle" />
    </div>
  )
}

function Looks() {
  return (
    <div className="tk-looks" aria-hidden="true">
      <span className="tk-looks__win tk-looks__win--light">
        <i />
        <i />
      </span>
      <span className="tk-looks__win tk-looks__win--dark">
        <i />
        <i />
      </span>
      <span className="tk-looks__dots">
        {['#5fe3c0', '#7cc4ff', '#b9b0ff', '#ff9ec0', '#ffb58c', '#ffd66e'].map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
      </span>
    </div>
  )
}

function Synced() {
  return (
    <div className="tk-sync" aria-hidden="true">
      <span className="tk-sync__pc">
        <i />
      </span>
      <span className="tk-sync__arrows pixel">⇄</span>
      <span className="tk-sync__pc tk-sync__pc--laptop">
        <i />
      </span>
    </div>
  )
}

function Keys() {
  return (
    <div className="tk-keys" aria-hidden="true">
      {(onMac ? ['⌘K', '⌘F', 'S', 'Space', '⌘Z'] : ['Ctrl K', 'Ctrl F', 'S', 'Space', 'Ctrl Z']).map((key) => (
        <kbd key={key} className="key">
          {key}
        </kbd>
      ))}
    </div>
  )
}

function Repeats() {
  return (
    <div className="tk-repeat" aria-hidden="true">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => (
        <span key={day} className="tk-repeat__day" data-on={i < 5 ? '' : undefined}>
          <b className="pixel">{day}</b>
          {i < 5 && <i>☀️</i>}
        </span>
      ))}
      <span className="tk-repeat__label pixel">☀️ Morning stand-up · every weekday</span>
    </div>
  )
}

interface Tile {
  title: string
  body: string
  art: ReactNode
  wide?: boolean
}

export function Toolkit() {
  const [ref, live] = useInView<HTMLUListElement>(0.2)

  const tiles: readonly Tile[] = [
    {
      title: 'Today, Inbox, Week and Tags',
      body: 'One calm list for today, an Inbox for anything you don’t want to decide on yet, and a week you can drag tasks across.',
      art: <Views />,
      wide: true,
    },
    {
      title: 'Break it into steps',
      body: 'Ask Akyu to split a big task into small ones, each with an icon and a time.',
      art: <Steps live={live} />,
    },
    {
      title: 'It spots forgotten work',
      body: 'Spent 20 minutes on a file that isn’t on your list? Akyu offers to add it. Once, never nagging.',
      art: <Spotted />,
    },
    {
      title: 'Tasks that repeat',
      body: 'Every day, every weekday, or the days you pick. Each copy appears on its day.',
      art: <Repeats />,
    },
    {
      title: 'Make it yours',
      body: 'Light or dark, six accent colours or your own, and your own picture behind frosted panels.',
      art: <Looks />,
    },
    {
      title: 'Every computer, even offline',
      body: 'Sign in on another computer and everything is there. Offline, changes wait and sync later.',
      art: <Synced />,
    },
    {
      title: 'Keyboard all the way',
      body: 'Everything in the planner works from the keyboard, with search across every task and note.',
      art: <Keys />,
      wide: true,
    },
  ]

  return (
    <section className="section toolkit" id="toolkit" data-recap="And the rest">
      <div className="wrap">
        <header className="sechead" data-reveal>
          <p className="kicker pixel">
            <b>08</b>
            <span>And the rest</span>
          </p>
          <h2>A planner that doesn’t feel like homework.</h2>
          <p className="lede">Everything you’d expect, made calm. Nothing to set up, nothing to keep tidy.</p>
        </header>

        <ul className="toolkit__grid" ref={ref}>
          {tiles.map((tile) => (
            <li key={tile.title} className={`toolkit__tile card ${tile.wide ? 'toolkit__tile--wide' : ''}`} data-reveal>
              <div className="toolkit__art">{tile.art}</div>
              <h3>{tile.title}</h3>
              <p className="small soft">{tile.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
