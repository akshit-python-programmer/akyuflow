import { copy } from '../lib/copy'
import './Familiar.css'

interface Moment {
  /** The moment, in the visitor's own words. */
  feel: string
  /** What Akyu does about it. */
  akyu: string
  /** The part of Akyu that does it, and where on the page it is shown. */
  feature: string
  href: string
}

/**
 * The everyday moments of ADHD and time blindness, each paired with the part of
 * Akyu that helps. Relatable, not clinical: never say Akyu treats anything.
 * Every answer is something the app does today.
 */
const MOMENTS: readonly Moment[] = [
  {
    feel: 'One thing runs over and the whole plan falls apart.',
    akyu: 'Replan from now moves the rest of your day around what actually happened. One click.',
    feature: 'Replan from now',
    href: '#slips',
  },
  {
    feel: 'The big task waits all day because starting is the hardest part.',
    akyu: 'Ask Akyu to break it into small steps, then start a timer on the first tiny one.',
    feature: 'Break into steps',
    href: '#toolkit',
  },
  {
    feel: "You've set up five planner apps and abandoned every one.",
    akyu: 'Akyu has nothing to maintain. You just talk to it.',
    feature: 'Talk to Akyu',
    href: '#talk',
  },
  {
    feel: 'You sit down for “five minutes” and look up two hours later.',
    akyu: 'The ghost is your timer, draining on top of your screen, so time stays where you can see it.',
    feature: 'The ghost timer',
    href: '#time',
  },
  {
    feel: 'You open one tab for research and end up three videos deep.',
    akyu: 'Akyu notices the rabbit hole and asks, kindly, whether you want to head back.',
    feature: 'Drift nudges',
    href: '#nudge',
  },
  {
    feel: 'A two-line message takes you forty minutes to send.',
    akyu: 'Select it, press a shortcut, and Akyu tidies the wording so you can hit send.',
    feature: 'Fix my message',
    href: '#write',
  },
]

export function Familiar() {
  const c = copy()

  return (
    <section className="section familiar" id="adhd" data-recap={c.familiar.recap}>
      <div className="wrap">
        <h2 data-reveal>
          {c.familiar.title} <span className="familiar__soft">{c.familiar.soft}</span>
        </h2>
        <p className="lede familiar__lede" data-reveal>
          {c.familiar.lede}
        </p>
        <ul className="familiar__list">
          {MOMENTS.map((m) => (
            <li key={m.feel} className="familiar__item" data-reveal>
              <p className="familiar__feel">{m.feel}</p>
              <p className="familiar__akyu">
                <span className="familiar__arrow pixel" aria-hidden="true">
                  →
                </span>
                <span>{m.akyu}</span>
              </p>
              <a className="captag pixel familiar__tag" href={m.href}>
                {m.feature}
              </a>
            </li>
          ))}
        </ul>
        <p className="familiar__fine small soft">{c.familiar.fine}</p>
      </div>
    </section>
  )
}
